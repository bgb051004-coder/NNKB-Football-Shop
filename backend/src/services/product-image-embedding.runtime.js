import prisma from '../config/prisma.js';
import { generateImageEmbedding } from './ai-embedding.service.js';
import * as imageStorage from './image-storage.service.js';
import { createProductImageEmbeddingLifecycle } from './product-image-embedding.lifecycle.js';
import { createProductImageEmbeddingRepository } from './product-image-embedding.repository.js';
import { notificationEvents } from '../modules/notifications/notification-events.service.js';

const productImageEmbeddingLifecycle = createProductImageEmbeddingLifecycle({
  repository: createProductImageEmbeddingRepository(prisma),
  aiClient: { generateImageEmbedding },
  storage: imageStorage,
  onFailure: async ({ job, errorCode }) => {
    const image = await prisma.productImage.findUnique({
      where: { id: job.productImageId },
      select: {
        id: true,
        product: { select: { id: true, productCode: true, name: true } },
      },
    });
    if (!image) return;

    await notificationEvents.createAdminNotification({
      type: 'AI',
      title: 'Tạo embedding ảnh thất bại',
      content: `Không thể tạo embedding cho ảnh của sản phẩm ${image.product.productCode} – ${image.product.name}. Mã lỗi: ${errorCode}`,
      relatedEntityType: 'PRODUCT_IMAGE',
      relatedEntityId: image.id,
      eventKey: `AI_EMBEDDING_FAILED:${job.historyId}`,
    });
  },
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
