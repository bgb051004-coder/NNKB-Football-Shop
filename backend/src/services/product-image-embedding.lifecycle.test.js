import assert from 'node:assert/strict';
import test from 'node:test';

import { AppError } from '../utils/app-error.js';
import { createProductImageEmbeddingLifecycle } from './product-image-embedding.lifecycle.js';

function createHarness({
  generateImageEmbedding = async () => ({
    embedding: Array(512).fill(0.25),
    modelName: 'openai/clip-vit-base-patch32',
    dimensions: 512,
  }),
  onFailure = async () => {},
} = {}) {
  const state = {
    imageStatus: 'PENDING',
    imageUrl: '/uploads/products/old.jpg',
    pendingImageUrl: null,
    embedding: null,
    historyStatus: 'PROCESSING',
    deletedImages: [],
    completed: [],
    failures: [],
    warningLogs: [],
    nextPendingId: 0,
    reservedReplacement: false,
    imageDeleted: false,
    stagingCleanupDone: false,
  };

  const repository = {
    async reserveNewImage({ productImageId }) {
      return {
        historyId: 'history-new',
        productImageId,
        productId: 'product-1',
        imageUrl: state.imageUrl,
        pendingImageUrl: null,
        source: 'IMAGE_CREATED',
      };
    },
    async reserveFailedImageRetry({ productImageId, triggeredByAdminId }) {
      state.retryRequestedBy = triggeredByAdminId;
      return {
        historyId: 'history-retry',
        productImageId,
        productId: 'product-1',
        imageUrl: state.imageUrl,
        pendingImageUrl: null,
        source: 'ADMIN_RETRY',
      };
    },
    async reserveReplacement({ productImageId, pendingImageKey }) {
      if (state.reservedReplacement) {
        throw new AppError(
          409,
          'PRODUCT_REPLACEMENT_ALREADY_PROCESSING',
          'A replacement is already processing.'
        );
      }

      state.reservedReplacement = true;
      state.pendingImageUrl = pendingImageKey;
      return {
        historyId: `history-replacement-${pendingImageKey}`,
        productImageId,
        productId: 'product-1',
        imageUrl: state.imageUrl,
        pendingImageUrl: pendingImageKey,
        source: 'IMAGE_REPLACED',
      };
    },
    async completeNewImage(job, result) {
      if (state.imageDeleted) return false;
      state.embedding = result.embedding;
      state.imageStatus = 'SUCCESS';
      state.historyStatus = 'SUCCESS';
      state.completed.push(job.historyId);
      return true;
    },
    async completeReplacement(job, result, imageUrl) {
      if (
        state.imageDeleted
        || state.pendingImageUrl !== job.pendingImageUrl
      ) {
        return false;
      }

      state.imageUrl = imageUrl;
      state.pendingImageUrl = null;
      state.embedding = result.embedding;
      state.imageStatus = 'SUCCESS';
      state.historyStatus = 'SUCCESS';
      state.completed.push(job.historyId);
      return true;
    },
    async failJob(job, message) {
      if (state.imageDeleted) return false;
      if (state.historyStatus === 'SUCCESS') return false;
      if (job.source === 'IMAGE_REPLACED') {
        state.pendingImageUrl = null;
      } else {
        state.imageStatus = 'FAILED';
      }
      state.historyStatus = 'FAILED';
      state.failures.push({ historyId: job.historyId, message });
      return true;
    },
    async isImageUrlReferenced(imageUrl) {
      return state.imageUrl === imageUrl;
    },
    async recoverInterruptedJobs() {
      return ['pending/orphan.jpg'];
    },
    async listReferencedPendingImageKeys() {
      return [];
    },
    async findUnstartedPendingImages() {
      return [];
    },
    async deleteProductImage() {
      state.imageDeleted = true;
      return {
        imageUrl: state.imageUrl,
        pendingImageUrl: state.pendingImageUrl,
      };
    },
  };

  const storage = {
    async finalizeStagedImage(stagingKey) {
      state.nextPendingId += 1;
      return `pending/candidate-${state.nextPendingId}.jpg`;
    },
    async deleteStagedImage() {},
    async readStoredImage(storageKey) {
      return {
        buffer: Buffer.from(storageKey),
        filename: storageKey.split('/').pop(),
        mimeType: 'image/jpeg',
      };
    },
    async copyPendingImageToProducts() {
      return 'products/replacement.jpg';
    },
    getProductImageStorageKey(imageUrl) {
      return imageUrl.replace('/uploads/', '');
    },
    getImagePublicUrl(storageKey) {
      return `/uploads/${storageKey}`;
    },
    async deleteStoredImage(storageKey) {
      state.deletedImages.push(storageKey);
    },
    async cleanupStagedImages() {
      state.stagingCleanupDone = true;
    },
    async listStoredImageKeys() {
      return [];
    },
  };

  const lifecycle = createProductImageEmbeddingLifecycle({
    repository,
    aiClient: { generateImageEmbedding },
    storage,
    onFailure,
    logger: {
      error() {},
      warn(message, metadata) {
        state.warningLogs.push({ message, metadata });
      },
    },
  });

  return { lifecycle, repository, state };
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });

  return { promise, resolve, reject };
}

test('new image processing stores its embedding only on success', async () => {
  const { lifecycle, state } = createHarness();

  await lifecycle.startNewImageEmbedding({ productImageId: 'image-1' });
  await lifecycle.waitForIdle();

  assert.equal(state.imageStatus, 'SUCCESS');
  assert.equal(state.historyStatus, 'SUCCESS');
  assert.equal(state.embedding.length, 512);
  assert.deepEqual(state.completed, ['history-new']);
  assert.equal(state.failures.length, 0);
});

test('failed new image processing marks the image failed without an embedding', async () => {
  const { lifecycle, state } = createHarness({
    generateImageEmbedding: async () => {
      throw new AppError(503, 'AI_SERVICE_UNAVAILABLE', 'Unavailable.');
    },
  });

  await lifecycle.startNewImageEmbedding({ productImageId: 'image-1' });
  await lifecycle.waitForIdle();

  assert.equal(state.imageStatus, 'FAILED');
  assert.equal(state.historyStatus, 'FAILED');
  assert.equal(state.embedding, null);
  assert.match(state.failures[0].message, /AI_SERVICE_UNAVAILABLE/);
  assert.equal(state.warningLogs.length, 1);
  assert.equal(state.warningLogs[0].metadata.errorCode, 'AI_SERVICE_UNAVAILABLE');
  assert.doesNotMatch(state.warningLogs[0].metadata.errorCode, /Embedding processing failed/);
});

test('a persisted embedding failure emits one Admin notification callback', async () => {
  const failures = [];
  const { lifecycle, state } = createHarness({
    generateImageEmbedding: async () => {
      throw new AppError(503, 'AI_SERVICE_UNAVAILABLE', 'Unavailable.');
    },
    onFailure: async (event) => failures.push(event),
  });

  await lifecycle.startNewImageEmbedding({ productImageId: 'image-1' });
  await lifecycle.waitForIdle();

  assert.equal(state.imageStatus, 'FAILED');
  assert.equal(failures.length, 1);
  assert.equal(failures[0].job.historyId, 'history-new');
  assert.match(failures[0].errorCode, /AI_SERVICE_UNAVAILABLE/);
});

test('manual retry is scheduled with the Admin actor', async () => {
  const { lifecycle, state } = createHarness();
  state.imageStatus = 'FAILED';

  const result = await lifecycle.retryFailedImageEmbedding({
    productImageId: 'image-1',
    triggeredByAdminId: 'admin-1',
  });
  await lifecycle.waitForIdle();

  assert.equal(result.historyId, 'history-retry');
  assert.equal(state.retryRequestedBy, 'admin-1');
  assert.equal(state.imageStatus, 'SUCCESS');
  assert.deepEqual(state.completed, ['history-retry']);
});

test('failed replacement preserves the active image and embedding and removes the candidate', async () => {
  const { lifecycle, state } = createHarness({
    generateImageEmbedding: async () => {
      throw new AppError(503, 'AI_SERVICE_UNAVAILABLE', 'Unavailable.');
    },
  });
  state.imageStatus = 'SUCCESS';
  state.embedding = 'old-vector';

  await lifecycle.startReplacementEmbedding({
    productImageId: 'image-1',
    stagingKey: '.staging/new.jpg',
  });
  await lifecycle.waitForIdle();

  assert.equal(state.imageUrl, '/uploads/products/old.jpg');
  assert.equal(state.imageStatus, 'SUCCESS');
  assert.equal(state.embedding, 'old-vector');
  assert.equal(state.pendingImageUrl, null);
  assert.ok(state.deletedImages.includes('pending/candidate-1.jpg'));
});

test('successful replacement swaps the image and embedding after generation completes', async () => {
  const gate = deferred();
  const { lifecycle, state } = createHarness({
    generateImageEmbedding: () => gate.promise,
  });
  state.imageStatus = 'SUCCESS';
  state.embedding = 'old-vector';

  const replacement = lifecycle.startReplacementEmbedding({
    productImageId: 'image-1',
    stagingKey: '.staging/new.jpg',
  });
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(state.imageUrl, '/uploads/products/old.jpg');
  assert.equal(state.embedding, 'old-vector');
  assert.equal(state.pendingImageUrl, 'pending/candidate-1.jpg');

  gate.resolve({
    embedding: Array(512).fill(0.5),
    modelName: 'openai/clip-vit-base-patch32',
    dimensions: 512,
  });
  await replacement;
  await lifecycle.waitForIdle();

  assert.equal(state.imageUrl, '/uploads/products/replacement.jpg');
  assert.equal(state.embedding[0], 0.5);
  assert.equal(state.pendingImageUrl, null);
  assert.ok(state.deletedImages.includes('products/old.jpg'));
  assert.ok(state.deletedImages.includes('pending/candidate-1.jpg'));
});

test('an ambiguous database response never deletes a promoted image already referenced by data', async () => {
  const { lifecycle, repository, state } = createHarness();
  state.imageStatus = 'SUCCESS';
  state.embedding = 'old-vector';
  const completeReplacement = repository.completeReplacement;
  repository.completeReplacement = async (...args) => {
    await completeReplacement(...args);
    throw new Error('Database response was interrupted.');
  };

  await lifecycle.startReplacementEmbedding({
    productImageId: 'image-1',
    stagingKey: '.staging/new.jpg',
  });
  await lifecycle.waitForIdle();

  assert.equal(state.imageUrl, '/uploads/products/replacement.jpg');
  assert.ok(!state.deletedImages.includes('products/replacement.jpg'));
});

test('only one replacement is reserved for a product at a time', async () => {
  const gate = deferred();
  const { lifecycle, state } = createHarness({
    generateImageEmbedding: () => gate.promise,
  });
  state.imageStatus = 'SUCCESS';
  state.embedding = 'old-vector';

  const firstReplacement = lifecycle.startReplacementEmbedding({
    productImageId: 'image-1',
    stagingKey: '.staging/first.jpg',
  });
  await new Promise((resolve) => setImmediate(resolve));

  await assert.rejects(
    lifecycle.startReplacementEmbedding({
      productImageId: 'image-2',
      stagingKey: '.staging/second.jpg',
    }),
    (error) => error.code === 'PRODUCT_REPLACEMENT_ALREADY_PROCESSING'
  );

  gate.resolve({
    embedding: Array(512).fill(0.5),
    modelName: 'openai/clip-vit-base-patch32',
    dimensions: 512,
  });
  await firstReplacement;
  await lifecycle.waitForIdle();

  assert.equal(state.completed.length, 1);
  assert.ok(state.deletedImages.includes('pending/candidate-2.jpg'));
});

test('a reserved job that cannot be scheduled is failed and its replacement file is cleaned', async () => {
  const { lifecycle, state } = createHarness({
    generateImageEmbedding: async (_buffer, { signal }) => new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(new Error('aborted')), {
        once: true,
      });
    }),
  });
  const job = {
    historyId: 'history-schedule-failure',
    productImageId: 'image-1',
    productId: 'product-1',
    imageUrl: state.imageUrl,
    pendingImageUrl: 'pending/candidate.jpg',
    source: 'IMAGE_REPLACED',
  };
  state.pendingImageUrl = job.pendingImageUrl;

  await lifecycle.scheduleReservedJob(job);
  await assert.rejects(
    lifecycle.scheduleReservedJob(job),
    (error) => error.code === 'EMBEDDING_ALREADY_PROCESSING'
  );

  assert.equal(state.historyStatus, 'FAILED');
  assert.equal(state.pendingImageUrl, null);
  assert.ok(state.deletedImages.includes(job.pendingImageUrl));
  await lifecycle.stop();
});

test('a late embedding result cannot restore an image deleted while processing', async () => {
  const gate = deferred();
  const { lifecycle, state } = createHarness({
    generateImageEmbedding: () => gate.promise,
  });

  await lifecycle.startNewImageEmbedding({ productImageId: 'image-1' });
  await new Promise((resolve) => setImmediate(resolve));
  await lifecycle.deleteProductImage({ productImageId: 'image-1' });

  gate.resolve({
    embedding: Array(512).fill(0.5),
    modelName: 'openai/clip-vit-base-patch32',
    dimensions: 512,
  });
  await lifecycle.waitForIdle();

  assert.equal(state.imageDeleted, true);
  assert.deepEqual(state.completed, []);
});

test('startup recovery removes interrupted replacement candidates and stale staging files', async () => {
  const { lifecycle, state } = createHarness();

  await lifecycle.initialize();

  assert.ok(state.deletedImages.includes('pending/orphan.jpg'));
  assert.equal(state.stagingCleanupDone, true);
});
