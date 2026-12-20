import { randomUUID } from 'node:crypto';

import prisma from '../config/prisma.js';
import { AppError } from '../utils/app-error.js';

const EMBEDDING_DIMENSIONS = 512;

function throwProcessingConflict(error) {
  if (error?.code === 'P2002') {
    throw new AppError(
      409,
      'EMBEDDING_ALREADY_PROCESSING',
      'An embedding task is already processing for this image or product.'
    );
  }

  throw error;
}

async function lockProduct(tx, productId) {
  await tx.$queryRaw`
    SELECT id
    FROM products
    WHERE id = ${productId}::uuid
    FOR UPDATE
  `;
}

async function lockImage(tx, productImageId) {
  const rows = await tx.$queryRaw`
    SELECT
      id,
      product_id AS "productId",
      image_url AS "imageUrl",
      pending_image_url AS "pendingImageUrl",
      pending_is_primary AS "pendingIsPrimary",
      is_primary AS "isPrimary",
      embedding_status::text AS "embeddingStatus"
    FROM product_images
    WHERE id = ${productImageId}::uuid
    FOR UPDATE
  `;

  return rows[0] ?? null;
}

async function hasEmbedding(tx, productImageId) {
  const rows = await tx.$queryRaw`
    SELECT embedding IS NOT NULL AS "hasEmbedding"
    FROM product_image_embeddings
    WHERE product_image_id = ${productImageId}::uuid
  `;

  return rows[0]?.hasEmbedding === true;
}

async function assertNoProcessingHistory(tx, productImageId) {
  const processingHistory = await tx.embeddingHistory.findFirst({
    where: {
      productImageId,
      status: 'PROCESSING',
    },
    select: { id: true },
  });

  if (processingHistory) {
    throw new AppError(
      409,
      'EMBEDDING_ALREADY_PROCESSING',
      'An embedding task is already processing for this image.'
    );
  }
}

function createProcessingHistory(tx, {
  productImageId,
  triggeredByAdminId,
  source,
  startedAt,
}) {
  return tx.embeddingHistory.create({
    data: {
      productImageId,
      triggeredByAdminId,
      source,
      status: 'PROCESSING',
      startedAt,
    },
    select: { id: true },
  });
}

async function createEmbeddingVector(tx, productImageId, result) {
  if (
    !Array.isArray(result.embedding)
    || result.embedding.length !== EMBEDDING_DIMENSIONS
    || !result.embedding.every(
      (value) => typeof value === 'number' && Number.isFinite(value)
    )
    || typeof result.modelName !== 'string'
  ) {
    throw new AppError(
      502,
      'AI_INVALID_RESPONSE',
      'AI Service returned an invalid embedding response.'
    );
  }

  const vector = `[${result.embedding.join(',')}]`;

  await tx.$executeRaw`
    INSERT INTO product_image_embeddings (
      id,
      product_image_id,
      embedding,
      model_name,
      updated_at
    )
    VALUES (
      ${randomUUID()}::uuid,
      ${productImageId}::uuid,
      ${vector}::vector,
      ${result.modelName},
      NOW()
    )
    ON CONFLICT (product_image_id)
    DO UPDATE SET
      embedding = EXCLUDED.embedding,
      model_name = EXCLUDED.model_name,
      updated_at = NOW()
  `;
}

async function promotePendingPrimary(tx, job, image) {
  if (image.pendingIsPrimary !== true) return false;

  await tx.productImage.updateMany({
    where: {
      productId: job.productId,
      isPrimary: true,
      id: { not: job.productImageId },
    },
    data: { isPrimary: false },
  });

  return true;
}

async function getLockedJobRows(tx, job) {
  await lockProduct(tx, job.productId);
  const image = await lockImage(tx, job.productImageId);
  if (!image) return { image: null, history: null };

  const history = await tx.embeddingHistory.findUnique({
    where: { id: job.historyId },
    select: { id: true, status: true },
  });

  return { image, history };
}

async function reserveNewImageInTransaction(
  tx,
  { productImageId, triggeredByAdminId }
) {
  const existingImage = await tx.productImage.findUnique({
    where: { id: productImageId },
    select: { productId: true },
  });

  if (!existingImage) {
    throw new AppError(404, 'PRODUCT_IMAGE_NOT_FOUND', 'Product image not found.');
  }

  await lockProduct(tx, existingImage.productId);
  const image = await lockImage(tx, productImageId);
  if (!image) {
    throw new AppError(404, 'PRODUCT_IMAGE_NOT_FOUND', 'Product image not found.');
  }

  if (image.embeddingStatus !== 'PENDING' || image.pendingImageUrl !== null) {
    throw new AppError(
      409,
      'EMBEDDING_NOT_PENDING',
      'Only a new pending image can start embedding.'
    );
  }

  if (await hasEmbedding(tx, productImageId)) {
    throw new AppError(
      409,
      'EMBEDDING_ALREADY_EXISTS',
      'An image with an existing embedding cannot start as a new image.'
    );
  }

  await assertNoProcessingHistory(tx, productImageId);
  const startedAt = new Date();
  const history = await createProcessingHistory(tx, {
    productImageId,
    triggeredByAdminId,
    source: 'IMAGE_CREATED',
    startedAt,
  });

  await tx.productImage.update({
    where: { id: productImageId },
    data: { embeddingStatus: 'PROCESSING' },
  });

  return {
    historyId: history.id,
    productImageId,
    productId: image.productId,
    imageUrl: image.imageUrl,
    pendingImageUrl: null,
    source: 'IMAGE_CREATED',
  };
}

async function reserveReplacementInTransaction(
  tx,
  {
    productImageId,
    pendingImageKey,
    triggeredByAdminId,
    pendingIsPrimary = false,
  }
) {
  const existingImage = await tx.productImage.findUnique({
    where: { id: productImageId },
    select: { productId: true },
  });

  if (!existingImage) {
    throw new AppError(404, 'PRODUCT_IMAGE_NOT_FOUND', 'Product image not found.');
  }

  await lockProduct(tx, existingImage.productId);
  const image = await lockImage(tx, productImageId);
  if (!image) {
    throw new AppError(404, 'PRODUCT_IMAGE_NOT_FOUND', 'Product image not found.');
  }

  if (image.embeddingStatus !== 'SUCCESS' || image.pendingImageUrl !== null) {
    throw new AppError(
      409,
      'IMAGE_REPLACEMENT_NOT_ALLOWED',
      'Only an image with an active embedding can be replaced.'
    );
  }

  const existingReplacement = await tx.productImage.findFirst({
    where: {
      productId: image.productId,
      pendingImageUrl: { not: null },
    },
    select: { id: true },
  });

  if (existingReplacement) {
    throw new AppError(
      409,
      'PRODUCT_REPLACEMENT_ALREADY_PROCESSING',
      'A product image replacement is already processing.'
    );
  }

  if (!(await hasEmbedding(tx, productImageId))) {
    throw new AppError(
      409,
      'IMAGE_EMBEDDING_NOT_FOUND',
      'The current image has no active embedding to preserve.'
    );
  }

  await assertNoProcessingHistory(tx, productImageId);
  const startedAt = new Date();
  const history = await createProcessingHistory(tx, {
    productImageId,
    triggeredByAdminId,
    source: 'IMAGE_REPLACED',
    startedAt,
  });

  await tx.productImage.update({
    where: { id: productImageId },
    data: {
      pendingImageUrl: pendingImageKey,
      pendingIsPrimary: pendingIsPrimary ? true : null,
    },
  });

  return {
    historyId: history.id,
    productImageId,
    productId: image.productId,
    imageUrl: image.imageUrl,
    pendingImageUrl: pendingImageKey,
    source: 'IMAGE_REPLACED',
  };
}

async function setPrimaryImageInTransaction(tx, {
  productId,
  productImageId,
}) {
  await lockProduct(tx, productId);
  const image = await lockImage(tx, productImageId);

  if (!image || image.productId !== productId) {
    throw new AppError(404, 'PRODUCT_IMAGE_NOT_FOUND', 'Product image not found.');
  }

  if (
    image.embeddingStatus !== 'SUCCESS'
    || !(await hasEmbedding(tx, productImageId))
  ) {
    throw new AppError(
      409,
      'PRIMARY_IMAGE_NOT_READY',
      'Only an image with a successful embedding can be primary.'
    );
  }

  await tx.productImage.updateMany({
    where: {
      productId,
      isPrimary: true,
      id: { not: productImageId },
    },
    data: { isPrimary: false },
  });
  await tx.productImage.updateMany({
    where: {
      productId,
      pendingIsPrimary: true,
      id: { not: productImageId },
    },
    data: { pendingIsPrimary: null },
  });
  await tx.productImage.update({
    where: { id: productImageId },
    data: { isPrimary: true, pendingIsPrimary: null },
  });
}

async function deleteProductImagesInTransaction(tx, {
  productId,
  productImageIds,
  replacementPrimaryImageId,
}) {
  const uniqueIds = [...new Set(productImageIds)];
  if (uniqueIds.length === 0) return [];

  await lockProduct(tx, productId);
  const rows = await tx.$queryRaw`
    SELECT
      id,
      product_id AS "productId",
      image_url AS "imageUrl",
      pending_image_url AS "pendingImageUrl",
      is_primary AS "isPrimary",
      embedding_status::text AS "embeddingStatus"
    FROM product_images
    WHERE product_id = ${productId}::uuid
    FOR UPDATE
  `;
  const selectedRows = rows.filter((row) => uniqueIds.includes(row.id));

  if (selectedRows.length !== uniqueIds.length) {
    throw new AppError(
      404,
      'PRODUCT_IMAGE_NOT_FOUND',
      'One or more product images were not found.'
    );
  }

  const remainingRows = rows.filter((row) => !uniqueIds.includes(row.id));
  if (remainingRows.length === 0) {
    throw new AppError(
      409,
      'PRODUCT_REQUIRES_IMAGE',
      'A product must retain at least one image.'
    );
  }

  const primaryIsRemoved = selectedRows.some((row) => row.isPrimary);
  if (primaryIsRemoved && !replacementPrimaryImageId) {
    throw new AppError(
      422,
      'PRIMARY_IMAGE_REQUIRED',
      'Select another successful image as primary before removing the current primary.'
    );
  }

  if (replacementPrimaryImageId) {
    if (uniqueIds.includes(replacementPrimaryImageId)) {
      throw new AppError(
        422,
        'IMAGE_OPERATION_CONFLICT',
        'The selected primary image cannot also be removed.'
      );
    }

    await setPrimaryImageInTransaction(tx, {
      productId,
      productImageId: replacementPrimaryImageId,
    });
  }

  await tx.productImage.deleteMany({
    where: {
      productId,
      id: { in: uniqueIds },
    },
  });

  return selectedRows.map(({ id, imageUrl, pendingImageUrl }) => ({
    productImageId: id,
    imageUrl,
    pendingImageUrl,
  }));
}

export function createProductImageEmbeddingRepository(database = prisma) {
  return {
    async reserveNewImage(args) {
      try {
        return await database.$transaction((tx) =>
          reserveNewImageInTransaction(tx, args)
        );
      } catch (error) {
        throwProcessingConflict(error);
      }
    },

    async reserveNewImageInTransaction(tx, args) {
      return reserveNewImageInTransaction(tx, args);
    },

    async reserveFailedImageRetry({ productImageId, triggeredByAdminId }) {
      try {
        return await database.$transaction(async (tx) => {
          const existingImage = await tx.productImage.findUnique({
            where: { id: productImageId },
            select: { productId: true },
          });

          if (!existingImage) {
            throw new AppError(404, 'PRODUCT_IMAGE_NOT_FOUND', 'Product image not found.');
          }

          await lockProduct(tx, existingImage.productId);
          const image = await lockImage(tx, productImageId);
          if (!image) {
            throw new AppError(404, 'PRODUCT_IMAGE_NOT_FOUND', 'Product image not found.');
          }

          if (image.embeddingStatus !== 'FAILED' || image.pendingImageUrl !== null) {
            throw new AppError(
              409,
              'EMBEDDING_RETRY_NOT_ALLOWED',
              'Only a failed new image without an active embedding can be retried.'
            );
          }

          if (await hasEmbedding(tx, productImageId)) {
            throw new AppError(
              409,
              'EMBEDDING_RETRY_NOT_ALLOWED',
              'An image with an existing embedding cannot be retried.'
            );
          }

          await assertNoProcessingHistory(tx, productImageId);
          const startedAt = new Date();
          const history = await createProcessingHistory(tx, {
            productImageId,
            triggeredByAdminId,
            source: 'ADMIN_RETRY',
            startedAt,
          });

          await tx.productImage.update({
            where: { id: productImageId },
            data: { embeddingStatus: 'PROCESSING', pendingIsPrimary: null },
          });

          return {
            historyId: history.id,
            productImageId,
            productId: image.productId,
            imageUrl: image.imageUrl,
            pendingImageUrl: null,
            source: 'ADMIN_RETRY',
          };
        });
      } catch (error) {
        throwProcessingConflict(error);
      }
    },

    async reserveReplacement(args) {
      try {
        return await database.$transaction((tx) =>
          reserveReplacementInTransaction(tx, args)
        );
      } catch (error) {
        throwProcessingConflict(error);
      }
    },

    async reserveReplacementInTransaction(tx, args) {
      return reserveReplacementInTransaction(tx, args);
    },

    async setPrimaryImageInTransaction(tx, args) {
      return setPrimaryImageInTransaction(tx, args);
    },

    async deleteProductImagesInTransaction(tx, args) {
      return deleteProductImagesInTransaction(tx, args);
    },

    async completeNewImage(job, result) {
      return database.$transaction(async (tx) => {
        const { image, history } = await getLockedJobRows(tx, job);
        if (
          !image
          || history?.status !== 'PROCESSING'
          || image.embeddingStatus !== 'PROCESSING'
          || image.pendingImageUrl !== null
        ) {
          return false;
        }

        await createEmbeddingVector(tx, job.productImageId, result);
        const makePrimary = await promotePendingPrimary(tx, job, image);
        await tx.productImage.update({
          where: { id: job.productImageId },
          data: {
            embeddingStatus: 'SUCCESS',
            pendingIsPrimary: null,
            ...(makePrimary ? { isPrimary: true } : {}),
          },
        });
        await tx.embeddingHistory.update({
          where: { id: job.historyId },
          data: {
            status: 'SUCCESS',
            completedAt: new Date(),
          },
        });

        return true;
      });
    },

    async completeReplacement(job, result, imageUrl) {
      return database.$transaction(async (tx) => {
        const { image, history } = await getLockedJobRows(tx, job);
        if (
          !image
          || history?.status !== 'PROCESSING'
          || image.pendingImageUrl !== job.pendingImageUrl
        ) {
          return false;
        }

        await createEmbeddingVector(tx, job.productImageId, result);
        const makePrimary = await promotePendingPrimary(tx, job, image);
        await tx.productImage.update({
          where: { id: job.productImageId },
          data: {
            imageUrl,
            pendingImageUrl: null,
            embeddingStatus: 'SUCCESS',
            pendingIsPrimary: null,
            ...(makePrimary ? { isPrimary: true } : {}),
          },
        });
        await tx.embeddingHistory.update({
          where: { id: job.historyId },
          data: {
            status: 'SUCCESS',
            completedAt: new Date(),
          },
        });

        return true;
      });
    },

    async failJob(job, errorMessage) {
      return database.$transaction(async (tx) => {
        const { image, history } = await getLockedJobRows(tx, job);
        if (!image || history?.status !== 'PROCESSING') return false;

        if (job.source === 'IMAGE_REPLACED') {
          if (image.pendingImageUrl !== job.pendingImageUrl) return false;

          await tx.productImage.update({
            where: { id: job.productImageId },
            data: { pendingImageUrl: null, pendingIsPrimary: null },
          });
        } else if (
          image.pendingImageUrl === null
          && image.embeddingStatus === 'PROCESSING'
        ) {
          await tx.productImage.update({
            where: { id: job.productImageId },
            data: { embeddingStatus: 'FAILED', pendingIsPrimary: null },
          });
        } else {
          return false;
        }

        await tx.embeddingHistory.update({
          where: { id: job.historyId },
          data: {
            status: 'FAILED',
            completedAt: new Date(),
            errorMessage,
          },
        });

        return true;
      });
    },

    async recoverInterruptedJobs() {
      return database.$transaction(async (tx) => {
        const histories = await tx.embeddingHistory.findMany({
          where: { status: 'PROCESSING' },
          select: {
            id: true,
            productImageId: true,
            productImage: {
              select: { productId: true },
            },
          },
        });

        const pendingKeys = [];
        for (const history of histories) {
          if (!history.productImage) continue;

          await lockProduct(tx, history.productImage.productId);
          const image = await lockImage(tx, history.productImageId);
          const currentHistory = await tx.embeddingHistory.findUnique({
            where: { id: history.id },
            select: { status: true },
          });

          if (!image || currentHistory?.status !== 'PROCESSING') continue;

          if (image.pendingImageUrl !== null) {
            pendingKeys.push(image.pendingImageUrl);
            await tx.productImage.update({
              where: { id: image.id },
              data: { pendingImageUrl: null, pendingIsPrimary: null },
            });
          } else {
            const hasExistingEmbedding = await hasEmbedding(tx, image.id);
            await tx.productImage.update({
              where: { id: image.id },
              data: {
                embeddingStatus: hasExistingEmbedding ? 'SUCCESS' : 'FAILED',
                pendingIsPrimary: null,
              },
            });
          }

          await tx.embeddingHistory.update({
            where: { id: history.id },
            data: {
              status: 'FAILED',
              completedAt: new Date(),
              errorMessage: 'Backend restarted before embedding completed.',
            },
          });
        }

        return pendingKeys;
      });
    },

    async findUnstartedPendingImages() {
      return database.productImage.findMany({
        where: {
          embeddingStatus: 'PENDING',
          embeddingHistories: { none: {} },
        },
        select: { id: true },
      });
    },

    async listReferencedPendingImageKeys() {
      const images = await database.productImage.findMany({
        where: { pendingImageUrl: { not: null } },
        select: { pendingImageUrl: true },
      });

      return images.map((image) => image.pendingImageUrl);
    },

    async isImageUrlReferenced(imageUrl) {
      const image = await database.productImage.findFirst({
        where: { imageUrl },
        select: { id: true },
      });

      return image !== null;
    },

    async deleteProductImage({ productImageId, replacementPrimaryImageId }) {
      return database.$transaction(async (tx) => {
        const existingImage = await tx.productImage.findUnique({
          where: { id: productImageId },
          select: { productId: true },
        });

        if (!existingImage) {
          throw new AppError(404, 'PRODUCT_IMAGE_NOT_FOUND', 'Product image not found.');
        }

        const deleted = await deleteProductImagesInTransaction(tx, {
          productId: existingImage.productId,
          productImageIds: [productImageId],
          replacementPrimaryImageId,
        });
        return deleted[0];
      });
    },
  };
}
