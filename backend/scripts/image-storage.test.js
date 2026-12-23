
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  saveStagedImage,
  finalizeStagedImage,
  deleteStoredImage,
  deleteStagedImage,
  getImagePublicUrl,
  getProductImageStorageKey,
  readStoredImage,
  copyPendingImageToProducts,
  STORAGE_DIRECTORY,
} from '../src/services/image-storage.service.js';

import {
  validateProductImage,
} from '../src/utils/image-validation.js';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const fixturePath = path.join(currentDirectory, 'fixtures', 'test-shirt.jpg');

let pass = 0;
let fail = 0;

async function test(name, callback) {
  try {
    await callback();
    pass += 1;
    console.log(`PASS: ${name}`);
  } catch (error) {
    fail += 1;
    console.error(`FAIL: ${name}`);
    console.error('Image storage test failed.', {
      errorName: typeof error?.name === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(error.name) ? error.name : 'Error',
      errorCode: typeof error?.code === 'string' && /^[A-Z0-9_]{1,80}$/.test(error.code) ? error.code : 'UNKNOWN',
    });
  }
}

async function main() {
  const buffer = await readFile(fixturePath);

  const file = {
    buffer,
    size: buffer.length,
    originalname: 'test-shirt.jpg',
    mimetype: 'image/jpeg',
  };

  let validation;

  await test('Validate valid JPG image', async () => {
    validation = await validateProductImage(file);
    assert.equal(validation.extension, 'jpg');
    assert.equal(validation.mimeType, 'image/jpeg');
    assert.ok(validation.width > 0);
    assert.ok(validation.height > 0);
  });

  let stagingKey;

  await test('Save image into staging directory', async () => {
    stagingKey = await saveStagedImage(
      buffer,
      validation.extension
    );

    assert.ok(stagingKey.startsWith('.staging/'));
  });

  await test('Reject staging path traversal', async () => {
    await assert.rejects(
      () => finalizeStagedImage(
        '.staging/../products/test.jpg'
      )
    );
  });

  let pendingKey;

  await test('Move staged image into private pending directory', async () => {
    pendingKey = await finalizeStagedImage(stagingKey, {
      pendingReplacement: true,
    });

    assert.ok(pendingKey.startsWith('pending/'));
  });

  await test('Reject public URL for pending image', async () => {
    assert.throws(() => getImagePublicUrl(pendingKey));
  });

  let copiedKey;

  await test('Read pending image and copy it into public product storage', async () => {
    const pendingImage = await readStoredImage(pendingKey);
    assert.deepEqual(pendingImage.buffer, buffer);
    assert.equal(pendingImage.mimeType, 'image/jpeg');

    copiedKey = await copyPendingImageToProducts(pendingKey);
    const imageUrl = getImagePublicUrl(copiedKey);
    assert.equal(getProductImageStorageKey(imageUrl), copiedKey);
  });

  let permanentKey;

  await test('Move another staged image into products directory', async () => {
    const anotherStagingKey = await saveStagedImage(
      buffer,
      validation.extension
    );

    permanentKey = await finalizeStagedImage(anotherStagingKey);

    assert.ok(permanentKey.startsWith('products/'));
  });

  await test('Generate public URL for permanent image', async () => {
    const url = getImagePublicUrl(permanentKey);

    assert.ok(url.startsWith('/uploads/products/'));
  });

  await test('Reject path traversal when generating public URL', async () => {
    assert.throws(() =>
      getImagePublicUrl('products/../pending/test.jpg')
    );
  });

  await test('Delete pending image', async () => {
    await deleteStoredImage(pendingKey);
  });

  await test('Delete copied image', async () => {
    await deleteStoredImage(copiedKey);
  });

  await test('Delete permanent image', async () => {
    await deleteStoredImage(permanentKey);
  });

  await test('Reject deleting staging image through public delete function', async () => {
    await assert.rejects(() =>
      deleteStoredImage('.staging/00000000-0000-0000-0000-000000000000.jpg')
    );
  });

  await test('Reject invalid image content', async () => {
    await assert.rejects(() =>
      validateProductImage({
        buffer: Buffer.from('not an image'),
        size: 13,
        originalname: 'fake.jpg',
        mimetype: 'image/jpeg',
      })
    );
  });

  console.log('\n========== IMAGE STORAGE TEST ==========');
  console.log(`PASS: ${pass}`);
  console.log(`FAIL: ${fail}`);
  console.log('========================================');

  if (fail > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error('Image storage test setup failed.', {
    errorName: typeof error?.name === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(error.name) ? error.name : 'Error',
    errorCode: typeof error?.code === 'string' && /^[A-Z0-9_]{1,80}$/.test(error.code) ? error.code : 'UNKNOWN',
  });
  process.exitCode = 1;
});
