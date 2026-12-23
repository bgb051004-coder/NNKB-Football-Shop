
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile, writeFile, unlink } from 'node:fs/promises';

import {
  DEVELOPMENT_DATABASE_IDENTITY,
  DEVELOPMENT_DATABASE_USERNAME,
  loadDevelopmentEnvironment,
} from '../src/config/development-environment.js';

function safeErrorMetadata(error) {
  return {
    errorName: typeof error?.name === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(error.name)
      ? error.name
      : 'Error',
    errorCode: typeof error?.code === 'string'
      && /^[A-Z0-9_]{1,80}$/.test(error.code)
      ? error.code
      : 'UNKNOWN',
  };
}

const MANIFEST_URL = new URL(
  './.product-image-e2e-fixture.json',
  import.meta.url
);
const IMAGE_URL = new URL('./fixtures/test-shirt.jpg', import.meta.url);
const MODEL_NAME = 'openai/clip-vit-base-patch32';

let prisma;
let storage;

async function initialize() {
  const configuredIdentity = loadDevelopmentEnvironment();
  assert.equal(configuredIdentity, DEVELOPMENT_DATABASE_IDENTITY);

  const prismaModule = await import('../src/config/prisma.js');
  const storageModule = await import('../src/services/image-storage.service.js');

  prisma = prismaModule.default;
  storage = storageModule;

  const rows = await prisma.$queryRaw`
    SELECT current_database() AS "databaseName",
           current_user AS "userName"
  `;

  assert.equal(rows[0]?.databaseName, 'nnkb_football_shop_dev');
  assert.equal(rows[0]?.userName, DEVELOPMENT_DATABASE_USERNAME);

  console.log(
    'PASS: Dev DB identity — localhost:5433/nnkb_football_shop_dev'
  );
}

async function insertVector(imageId) {
  const vector = `[${Array(512).fill(0.125).join(',')}]`;

  await prisma.$executeRaw`
    INSERT INTO product_image_embeddings (
      id, product_image_id, embedding, model_name, updated_at
    )
    VALUES (
      ${randomUUID()}::uuid,
      ${imageId}::uuid,
      ${vector}::vector,
      ${MODEL_NAME},
      NOW()
    )
  `;
}


async function cleanup(data) {
  if (!data) return;

  // Thu thập file của tất cả ảnh hiện còn gắn với Product fixture.
  const imageRows = data.productId
    ? await prisma.productImage.findMany({
        where: { productId: data.productId },
        select: {
          imageUrl: true,
          pendingImageUrl: true,
        },
      })
    : [];

  const storageKeys = new Set();

  // Bao gồm ảnh gốc, kể cả khi API đã thay thế hoặc xóa bản ghi ảnh.
  if (data.storageKey) {
    storageKeys.add(data.storageKey);
  }

  for (const image of imageRows) {
    if (image.imageUrl) {
      storageKeys.add(
        storage.getProductImageStorageKey(image.imageUrl)
      );
    }

    if (image.pendingImageUrl) {
      storageKeys.add(image.pendingImageUrl);
    }
  }

  // Xóa dữ liệu fixture trong DB.
  await prisma.$transaction(async (tx) => {
    if (data.productId) {
      await tx.product.deleteMany({
        where: { id: data.productId },
      });
    }

    if (data.teamId) {
      await tx.team.deleteMany({
        where: { id: data.teamId },
      });
    }

    if (data.categoryId) {
      await tx.category.deleteMany({
        where: { id: data.categoryId },
      });
    }
  });

  // Xóa các file ảnh vật lý sau khi DB đã được dọn.
  for (const storageKey of storageKeys) {
    await storage.deleteStoredImage(storageKey);
  }

  console.log(
    `PASS: Fixture database rows and ${storageKeys.size} image file(s) cleaned.`
  );
}


async function createFixture() {
  try {
    await readFile(MANIFEST_URL);
    throw new Error(
      'An existing fixture manifest was found. Run cleanup before creating another fixture.'
    );
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  const token = randomUUID().replaceAll('-', '');
  const data = {
    categoryId: randomUUID(),
    teamId: randomUUID(),
    productId: randomUUID(),
    variantId: randomUUID(),
    imageId: randomUUID(),
    storageKey: null,
  };

  let stagingKey = null;

  try {
    const imageBuffer = await readFile(IMAGE_URL);

    stagingKey = await storage.saveStagedImage(imageBuffer, 'jpg');
    data.storageKey = await storage.finalizeStagedImage(stagingKey);
    stagingKey = null;

    const imageUrl = storage.getImagePublicUrl(data.storageKey);

    await prisma.category.create({
      data: {
        id: data.categoryId,
        name: `P34 E2E Category ${token.slice(0, 12)}`,
        normalizedName: `p34-e2e-category-${token}`,
        status: 'ACTIVE',
      },
    });

    await prisma.team.create({
      data: {
        id: data.teamId,
        name: `P34 E2E Team ${token.slice(0, 12)}`,
        normalizedName: `p34-e2e-team-${token}`,
        status: 'ACTIVE',
      },
    });

    await prisma.product.create({
      data: {
        id: data.productId,
        name: `P3.4 E2E Product ${token.slice(0, 12)}`,
        categoryId: data.categoryId,
        teamId: data.teamId,
        shirtType: 'HOME',
        price: 500000,
        status: 'ACTIVE',
      },
    });

    await prisma.productVariant.create({
      data: {
        id: data.variantId,
        productId: data.productId,
        size: 'M',
        stockQuantity: 10,
        status: 'ACTIVE',
      },
    });

    await prisma.productImage.create({
      data: {
        id: data.imageId,
        productId: data.productId,
        imageUrl,
        isPrimary: true,
        displayOrder: 0,
        embeddingStatus: 'SUCCESS',
      },
    });

    await insertVector(data.imageId);

    await prisma.embeddingHistory.create({
      data: {
        productImageId: data.imageId,
        source: 'IMAGE_CREATED',
        status: 'SUCCESS',
        startedAt: new Date(),
        completedAt: new Date(),
      },
    });

    await writeFile(
      MANIFEST_URL,
      JSON.stringify(data, null, 2),
      'utf8'
    );

    console.log('\nPASS: Product image E2E fixture created.');
    console.log(JSON.stringify(data, null, 2));
    console.log(`Product detail API: /api/v1/admin/products/${data.productId}`);
    console.log(`Image list API: /api/v1/admin/products/${data.productId}/images`);
  } catch (error) {
    if (stagingKey) {
      await storage.deleteStagedImage(stagingKey).catch(() => {});
    }

    await cleanup(data).catch((cleanupError) => {
      console.error('Fixture cleanup failed.', safeErrorMetadata(cleanupError));
    });

    throw error;
  }
}

async function cleanupFixture() {
  const data = JSON.parse(await readFile(MANIFEST_URL, 'utf8'));
  await cleanup(data);
  await unlink(MANIFEST_URL);
  console.log('PASS: Fixture manifest removed.');
}

try {
  await initialize();

  if (process.argv.includes('--cleanup')) {
    await cleanupFixture();
  } else {
    assert.equal(
      process.argv.length,
      2,
      'Only the optional --cleanup argument is supported.'
    );
    await createFixture();
  }
} catch (error) {
  console.error('Product image E2E fixture operation failed.', safeErrorMetadata(error));
  process.exitCode = 1;
} finally {
  if (prisma) {
    await prisma.$disconnect();
  }
}
