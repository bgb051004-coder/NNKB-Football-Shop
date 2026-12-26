import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import {
  adminEmbeddingHistoryQuerySchema,
  adminProductImagesQuerySchema,
  validateAdminProductPatchRequest,
  validateAdminProductCreateRequest,
} from './admin-product-image.validation.js';

function runValidation(req) {
  return new Promise((resolve) => {
    validateAdminProductPatchRequest(req, {}, (error) => resolve(error));
  });
}

function multipartRequest(body, files = []) {
  return {
    body,
    files,
    is: (contentType) => contentType === 'multipart/form-data',
  };
}

test('image and history list pagination accepts only the designed limits', () => {
  assert.deepEqual(
    adminProductImagesQuerySchema.parse({ page: '2', limit: '15' }),
    { page: 2, limit: 15 }
  );
  assert.deepEqual(
    adminEmbeddingHistoryQuerySchema.parse({}),
    { page: 1, limit: 10 }
  );
  assert.equal(
    adminProductImagesQuerySchema.safeParse({ limit: '20' }).success,
    false
  );
});

test('JSON product patch remains metadata-only', async () => {
  const req = {
    body: { description: 'Updated shirt description' },
    is: () => false,
  };

  assert.equal(await runValidation(req), undefined);
  assert.deepEqual(req.validatedBody, { description: 'Updated shirt description' });
  assert.equal(req.validatedImageMutation, null);
});

test('multipart patch rejects mismatched image metadata and file counts', async () => {
  const req = multipartRequest(
    { imageMetadata: '[]' },
    [{ originalname: 'candidate.jpg' }]
  );

  const error = await runValidation(req);
  assert.equal(error?.code, 'VALIDATION_ERROR');
});

test('multipart patch accepts a validated new image and its clientId', async () => {
  const buffer = await readFile(
    new URL('../../../scripts/fixtures/test-shirt.jpg', import.meta.url)
  );

  const req = multipartRequest({
    imageMetadata: JSON.stringify([{ clientId: 'new-primary' }]),
    primaryImageId: 'new-primary',
  }, [{
    buffer,
    originalname: 'shirt.jpg',
    mimetype: 'image/jpeg',
    size: buffer.length,
  }]);

  assert.equal(await runValidation(req), undefined);
  assert.equal(req.validatedImageMutation.uploads.length, 1);
  assert.equal(
    req.validatedImageMutation.uploads[0].imageInfo.extension,
    'jpg'
  );
  assert.equal(
    req.validatedImageMutation.uploads[0].metadata.clientId,
    'new-primary'
  );
  assert.equal(req.validatedImageMutation.primaryImageId, 'new-primary');
});

test('multipart patch rejects an empty primaryImageId', async () => {
  const req = multipartRequest({
    imageMetadata: JSON.stringify([{ clientId: 'new-primary' }]),
    primaryImageId: ' ',
  }, [{
    originalname: 'shirt.jpg',
  }]);

  const error = await runValidation(req);

  assert.equal(error?.code, 'VALIDATION_ERROR');
});

test('multipart patch accepts JSON-encoded removals without image files', async () => {
  const imageId = 'c71b1d83-60f2-4c0f-a0de-46e7a1a1d1b3';
  const req = multipartRequest({
    removeImageIds: JSON.stringify([imageId]),
  });

  assert.equal(await runValidation(req), undefined);
  assert.deepEqual(req.validatedImageMutation.removeImageIds, [imageId]);
});

test('multipart patch rejects repeated replacement targets', async () => {
  const replacementId = 'c71b1d83-60f2-4c0f-a0de-46e7a1a1d1b3';
  const req = multipartRequest({
    imageMetadata: JSON.stringify([
      { clientId: 'candidate-1', replaceImageId: replacementId },
      { clientId: 'candidate-2', replaceImageId: replacementId },
    ]),
  }, [
    { originalname: 'first.jpg' },
    { originalname: 'second.jpg' },
  ]);

  const error = await runValidation(req);
  assert.equal(error?.code, 'VALIDATION_ERROR');
});

test('multipart patch rejects malformed operation JSON and no-op requests', async () => {
  const malformed = await runValidation(
    multipartRequest({ removeImageIds: '[' })
  );
  assert.equal(malformed?.code, 'BAD_REQUEST');

  const noOp = await runValidation(multipartRequest({}));
  assert.equal(noOp?.code, 'BAD_REQUEST');
});


test('multipart Product create requires image and validates JSON variant/image metadata', async () => {
  const noImage = await new Promise((resolve) => {
    validateAdminProductCreateRequest({
      body: {
        seasonId: 'a4b1d64a-45e7-4d68-b0cf-36ec7e671ad1',
        categoryId: 'c71b1d83-60f2-4c0f-a0de-46e7a1a1d1b3',
        teamId: '1968cb03-885f-4811-b508-fc93d2dc9e72',
        shirtType: 'HOME',
        price: '100000',
        variants: JSON.stringify([{ size: 'M', stockQuantity: 0 }]),
      },
      files: [],
      is: () => true,
    }, {}, resolve);
  });
  assert.equal(noImage?.code, 'VALIDATION_ERROR');

  const buffer = await readFile(
    new URL('../../../scripts/fixtures/test-shirt.jpg', import.meta.url)
  );
  const req = multipartRequest({
    seasonId: 'a4b1d64a-45e7-4d68-b0cf-36ec7e671ad1',
    categoryId: 'c71b1d83-60f2-4c0f-a0de-46e7a1a1d1b3',
    teamId: '1968cb03-885f-4811-b508-fc93d2dc9e72',
    shirtType: 'HOME',
    price: '100000',
    variants: JSON.stringify([{ size: 'M', stockQuantity: 2 }]),
  }, [{
    buffer,
    originalname: 'shirt.jpg',
    mimetype: 'image/jpeg',
    size: buffer.length,
  }]);
  req.is = () => true;
  assert.equal(
    await new Promise((resolve) => validateAdminProductCreateRequest(req, {}, resolve)),
    undefined
  );
  assert.equal(req.validatedBody.price, 100000);
  assert.equal(req.validatedBody.variants[0].size, 'M');
  assert.equal(req.validatedProductImages.length, 1);
  assert.equal(req.validatedProductImages[0].metadata.isPrimary, true);
});
