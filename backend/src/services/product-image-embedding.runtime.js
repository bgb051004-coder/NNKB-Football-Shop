import prisma from '../config/prisma.js';
import { generateImageEmbedding } from './ai-embedding.service.js';
import * as imageStorage from './image-storage.service.js';
import { createProductImageEmbeddingLifecycle } from './product-image-embedding.lifecycle.js';
import { createProductImageEmbeddingRepository } from './product-image-embedding.repository.js';

const productImageEmbeddingLifecycle = createProductImageEmbeddingLifecycle({
  repository: createProductImageEmbeddingRepository(prisma),
  aiClient: { generateImageEmbedding },
  storage: imageStorage,
});

export const initializeProductImageEmbeddingLifecycle =
  productImageEmbeddingLifecycle.initialize;

export const stopProductImageEmbeddingLifecycle =
  productImageEmbeddingLifecycle.stop;

export const startNewImageEmbedding =
  productImageEmbeddingLifecycle.startNewImageEmbedding;

export const retryFailedImageEmbedding =
  productImageEmbeddingLifecycle.retryFailedImageEmbedding;

export const scheduleProductImageEmbedding =
  productImageEmbeddingLifecycle.scheduleReservedJob;

export const startReplacementEmbedding =
  productImageEmbeddingLifecycle.startReplacementEmbedding;

export const deleteProductImage =
  productImageEmbeddingLifecycle.deleteProductImage;

export const cleanupDeletedProductImages =
  productImageEmbeddingLifecycle.cleanupDeletedProductImages;
