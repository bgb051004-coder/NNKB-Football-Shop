import assert from 'node:assert/strict';
import test from 'node:test';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL =
  'postgresql://nnkb_dev_user@localhost:5433/nnkb_football_shop_dev';

const { createProductImageEmbeddingRepository } = await import(
  './product-image-embedding.repository.js'
);

function createFakeDatabase(imageRows) {
  const histories = [];
  let nextHistoryId = 0;
  let transactionQueue = Promise.resolve();
  const rawQueries = [];

  const tx = {
    async $queryRaw(strings, ...values) {
      const query = strings.join('?');
      rawQueries.push(query);

      if (query.includes('FROM products')) return [];

      if (query.includes('FROM product_images')) {
        const image = imageRows.get(values[0]);
        return image
          ? [{
              id: image.id,
              productId: image.productId,
              imageUrl: image.imageUrl,
              pendingImageUrl: image.pendingImageUrl,
              pendingIsPrimary: image.pendingIsPrimary ?? null,
              isPrimary: image.isPrimary,
              embeddingStatus: image.embeddingStatus,
            }]
          : [];
      }

      if (query.includes('embedding IS NOT NULL')) {
        const image = imageRows.get(values[0]);
        return image ? [{ hasEmbedding: image.hasEmbedding }] : [];
      }

      throw new Error(`Unexpected query: ${query}`);
    },
    productImage: {
      async findUnique({ where }) {
        const image = imageRows.get(where.id);
        return image ? { productId: image.productId } : null;
      },
      async findFirst({ where }) {
        return [...imageRows.values()].find((image) =>
          image.productId === where.productId
          && (where.pendingImageUrl === undefined || image.pendingImageUrl !== null)
          && (where.pendingIsPrimary === undefined
            || image.pendingIsPrimary === where.pendingIsPrimary)
        ) ?? null;
      },
      async update({ where, data }) {
        const image = imageRows.get(where.id);
        Object.assign(image, data);
        return image;
      },
      async updateMany({ where, data }) {
        let count = 0;
        for (const image of imageRows.values()) {
          if (
            image.productId === where.productId
            && image.isPrimary === where.isPrimary
            && image.id !== where.id?.not
          ) {
            Object.assign(image, data);
            count += 1;
          }
        }
        return { count };
      },
    },
    embeddingHistory: {
      async findFirst({ where }) {
        return histories.find((history) =>
          history.productImageId === where.productImageId
          && history.status === where.status
        ) ?? null;
      },
      async create({ data }) {
        const history = {
          id: `history-${++nextHistoryId}`,
          ...data,
        };
        histories.push(history);
        return { id: history.id };
      },
    },
  };

  const database = {
    async $transaction(callback) {
      const previous = transactionQueue;
      let release;
      transactionQueue = new Promise((resolve) => {
        release = resolve;
      });
      await previous;

      try {
        return await callback(tx);
      } finally {
        release();
      }
    },
  };

  return { database, histories, rawQueries };
}

test('database reservation enforces one replacement per product under concurrent requests', async () => {
  const images = new Map([
    ['image-1', {
      id: 'image-1',
      productId: 'product-1',
      imageUrl: '/uploads/products/one.jpg',
      pendingImageUrl: null,
      isPrimary: true,
      embeddingStatus: 'SUCCESS',
      hasEmbedding: true,
    }],
    ['image-2', {
      id: 'image-2',
      productId: 'product-1',
      imageUrl: '/uploads/products/two.jpg',
      pendingImageUrl: null,
      isPrimary: false,
      embeddingStatus: 'SUCCESS',
      hasEmbedding: true,
    }],
  ]);
  const { database, histories, rawQueries } = createFakeDatabase(images);
  const repository = createProductImageEmbeddingRepository(database);

  const results = await Promise.allSettled([
    repository.reserveReplacement({
      productImageId: 'image-1',
      pendingImageKey: 'pending/one.jpg',
    }),
    repository.reserveReplacement({
      productImageId: 'image-2',
      pendingImageKey: 'pending/two.jpg',
    }),
  ]);

  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  assert.equal(results.filter((result) => result.status === 'rejected').length, 1);
  assert.equal(histories.filter((history) => history.status === 'PROCESSING').length, 1);
  assert.ok(rawQueries.some((query) => query.includes('FOR UPDATE')));
});

test('new-image reservation rejects FAILED images and cannot be used as automatic retry', async () => {
  const image = {
    id: 'image-1',
    productId: 'product-1',
    imageUrl: '/uploads/products/one.jpg',
    pendingImageUrl: null,
    isPrimary: true,
    embeddingStatus: 'FAILED',
    hasEmbedding: false,
  };
  const { database, histories } = createFakeDatabase(
    new Map([['image-1', image]])
  );
  const repository = createProductImageEmbeddingRepository(database);

  await assert.rejects(
    repository.reserveNewImage({ productImageId: 'image-1' }),
    (error) => error.code === 'EMBEDDING_NOT_PENDING'
  );

  assert.equal(histories.length, 0);
  assert.equal(image.embeddingStatus, 'FAILED');
});

test('manual retry reserves only failed images without an active embedding', async () => {
  const image = {
    id: 'image-1',
    productId: 'product-1',
    imageUrl: '/uploads/products/one.jpg',
    pendingImageUrl: null,
    pendingIsPrimary: null,
    isPrimary: false,
    embeddingStatus: 'FAILED',
    hasEmbedding: false,
  };
  const { database, histories } = createFakeDatabase(
    new Map([['image-1', image]])
  );
  const repository = createProductImageEmbeddingRepository(database);

  const job = await repository.reserveFailedImageRetry({
    productImageId: 'image-1',
    triggeredByAdminId: 'admin-1',
  });

  assert.equal(image.embeddingStatus, 'PROCESSING');
  assert.equal(job.source, 'ADMIN_RETRY');
  assert.equal(histories.length, 1);
  assert.equal(histories[0].source, 'ADMIN_RETRY');
  assert.equal(histories[0].triggeredByAdminId, 'admin-1');
});

test('manual retry rejects an image that already has an active embedding', async () => {
  const image = {
    id: 'image-1',
    productId: 'product-1',
    imageUrl: '/uploads/products/one.jpg',
    pendingImageUrl: null,
    pendingIsPrimary: null,
    isPrimary: true,
    embeddingStatus: 'FAILED',
    hasEmbedding: true,
  };
  const { database, histories } = createFakeDatabase(
    new Map([['image-1', image]])
  );
  const repository = createProductImageEmbeddingRepository(database);

  await assert.rejects(
    repository.reserveFailedImageRetry({ productImageId: 'image-1' }),
    (error) => error.code === 'EMBEDDING_RETRY_NOT_ALLOWED'
  );

  assert.equal(histories.length, 0);
  assert.equal(image.embeddingStatus, 'FAILED');
});
