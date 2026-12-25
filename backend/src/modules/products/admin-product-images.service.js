import { randomUUID } from 'node:crypto';

import prisma from '../../config/prisma.js';
import * as imageStorage from '../../services/image-storage.service.js';
import { createProductImageEmbeddingRepository } from '../../services/product-image-embedding.repository.js';
import {
  cleanupDeletedProductImages,
  retryFailedImageEmbedding,
  scheduleProductImageEmbedding,
  startNewImageEmbedding,
} from '../../services/product-image-embedding.runtime.js';
import { AppError } from '../../utils/app-error.js';
import { notificationEvents } from '../notifications/notification-events.service.js';
import {
  getAdminProductById,
  updateProductMetadataInTransaction,
} from './admin-product.service.js';
import { nextTryOnState, toTryOnColumns } from './product-try-on.js';

const embeddingRepository = createProductImageEmbeddingRepository(prisma);

function getSafeErrorName(error) {
  return typeof error?.name === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(error.name)
    ? error.name
    : 'Error';
}

function getSafeErrorCode(error) {
  return typeof error?.code === 'string' && /^[A-Z0-9_]{1,80}$/.test(error.code)
    ? error.code
    : 'UNEXPECTED_ERROR';
}

function throwImageNotFound() {
  throw new AppError(
    404,
    'PRODUCT_IMAGE_NOT_FOUND',
    'Product image not found for this product.'
  );
}

function validateImageMutations({
  existingImages,
  uploads,
  removeImageIds,
  primaryImageId,
}) {
  const existingById = new Map(existingImages.map((image) => [image.id, image]));
  const uploadsByClientId = new Map(
    uploads.map((upload) => [upload.metadata.clientId, upload])
  );

  for (const upload of uploads) {
    if (existingById.has(upload.metadata.clientId)) {
      throw new AppError(
        422,
        'VALIDATION_ERROR',
        'An upload clientId cannot match an existing ProductImage ID.',
        [{ field: 'imageMetadata.clientId', message: 'Ambiguous image identifier.' }]
      );
    }

    if (
      upload.metadata.replaceImageId
      && !existingById.has(upload.metadata.replaceImageId)
    ) {
      throwImageNotFound();
    }
  }

  for (const imageId of removeImageIds) {
    if (!existingById.has(imageId)) throwImageNotFound();
  }

  const primaryUpload = primaryImageId
    ? uploadsByClientId.get(primaryImageId)
    : null;
  const primaryExisting = primaryImageId
    ? existingById.get(primaryImageId)
    : null;

  if (primaryUpload && primaryExisting) {
    throw new AppError(
      422,
      'VALIDATION_ERROR',
      'primaryImageId is ambiguous.',
      [{ field: 'primaryImageId', message: 'It matches both an upload and an existing image.' }]
    );
  }

  if (primaryImageId && !primaryUpload && !primaryExisting) {
    throwImageNotFound();
  }

  if (
    primaryExisting
    && removeImageIds.includes(primaryExisting.id)
  ) {
    throw new AppError(
      409,
      'IMAGE_OPERATION_CONFLICT',
      'The selected primary image cannot also be removed.'
    );
  }

  const replacedImageIds = new Set(
    uploads
      .map((upload) => upload.metadata.replaceImageId)
      .filter(Boolean)
  );
  if (removeImageIds.some((imageId) => replacedImageIds.has(imageId))) {
    throw new AppError(
      409,
      'IMAGE_OPERATION_CONFLICT',
      'An image cannot be replaced and removed in the same request.'
    );
  }

  return { primaryUpload, primaryExisting, existingById };
}

async function finalizeUploads(uploads) {
  const stagedKeys = [];
  const finalized = [];

  try {
    for (const upload of uploads) {
      const stagingKey = await imageStorage.saveStagedImage(
        upload.file.buffer,
        upload.imageInfo.extension
      );
      stagedKeys.push(stagingKey);

      const storageKey = await imageStorage.finalizeStagedImage(stagingKey, {
        pendingReplacement: Boolean(upload.metadata.replaceImageId),
      });
      stagedKeys.splice(stagedKeys.indexOf(stagingKey), 1);
      finalized.push({
        ...upload,
        storageKey,
        imageUrl: upload.metadata.replaceImageId
          ? null
          : imageStorage.getImagePublicUrl(storageKey),
      });
    }

    return { stagedKeys, finalized };
  } catch (error) {
    const cleanupErrors = [];
    for (const key of [...stagedKeys, ...finalized.map((image) => image.storageKey)]) {
      try {
        if (key.startsWith('.staging/')) {
          await imageStorage.deleteStagedImage(key);
        } else {
          await imageStorage.deleteStoredImage(key);
        }
      } catch (cleanupError) {
        cleanupErrors.push(getSafeErrorName(cleanupError));
      }
    }

    if (cleanupErrors.length) {
      console.error('Failed to clean staged product images.', {
        errorCode: getSafeErrorCode(error),
        cleanupErrorNames: cleanupErrors,
      });
      throw new AppError(
        500,
        'IMAGE_CLEANUP_FAILED',
        'Uploaded image cleanup failed.'
      );
    }

    throw error;
  }
}

// The try-on image shares the staging and cleanup path but is never a ProductImage.
async function finalizeProductUploads(uploads, tryOn) {
  const { stagedKeys, finalized } = await finalizeUploads(tryOn?.upload ? [...uploads, tryOn.upload] : uploads);
  return {
    stagedKeys,
    allFinalized: finalized,
    finalized: finalized.filter((upload) => !upload.isTryOn),
    tryOnUrl: finalized.find((upload) => upload.isTryOn)?.imageUrl ?? null,
  };
}

async function cleanupFinalizedUploads(finalized, stagedKeys = []) {
  const errors = [];
  for (const key of [
    ...stagedKeys,
    ...finalized.map((image) => image.storageKey),
  ]) {
    try {
      if (key.startsWith('.staging/')) {
        await imageStorage.deleteStagedImage(key);
      } else {
        await imageStorage.deleteStoredImage(key);
      }
    } catch (error) {
      errors.push(getSafeErrorName(error));
    }
  }

  if (errors.length) {
    console.error('Failed to clean uploaded product images.', {
      cleanupErrorNames: errors,
    });
    throw new AppError(
      500,
      'IMAGE_CLEANUP_FAILED',
      'Uploaded image cleanup failed.'
    );
  }
}

export async function listAdminProductImages(productId, query) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true },
  });
  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
  }

  const where = {
    productId,
    ...(query.embeddingStatus
      ? { embeddingStatus: query.embeddingStatus }
      : {}),
  };
  const offset = (query.page - 1) * query.limit;
  const [totalItems, images] = await Promise.all([
    prisma.productImage.count({ where }),
    prisma.productImage.findMany({
      where,
      select: {
        id: true,
        imageUrl: true,
        isPrimary: true,
        pendingIsPrimary: true,
        displayOrder: true,
        embeddingStatus: true,
        pendingImageUrl: true,
        embeddingHistories: {
          select: { startedAt: true, completedAt: true },
          orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
          take: 1,
        },
      },
      orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
      skip: offset,
      take: query.limit,
    }),
  ]);

  return {
    items: images.map((image) => {
      const { pendingImageUrl, pendingIsPrimary, embeddingHistories, ...data } = image;
      const latestHistory = embeddingHistories[0];
      return {
        ...data,
        pendingReplacement: pendingImageUrl !== null,
        pendingPrimary: pendingIsPrimary === true,
        ...(latestHistory
          ? {
              lastProcessedAt:
                latestHistory.completedAt ?? latestHistory.startedAt,
            }
          : {}),
      };
    }),
    pagination: {
      page: query.page,
      limit: query.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / query.limit),
    },
  };
}

export async function listAdminProductImageHistory(productId, imageId, query) {
  const image = await prisma.productImage.findFirst({
    where: { id: imageId, productId },
    select: { id: true },
  });
  if (!image) throwImageNotFound();

  const where = { productImageId: imageId };
  const offset = (query.page - 1) * query.limit;
  const [totalItems, histories] = await Promise.all([
    prisma.embeddingHistory.count({ where }),
    prisma.embeddingHistory.findMany({
      where,
      select: {
        id: true,
        source: true,
        status: true,
        startedAt: true,
        completedAt: true,
        errorMessage: true,
      },
      orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
      skip: offset,
      take: query.limit,
    }),
  ]);

  return {
    items: histories,
    pagination: {
      page: query.page,
      limit: query.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / query.limit),
    },
  };
}

export async function retryAdminProductImageEmbedding(
  productId,
  imageId,
  triggeredByAdminId
) {
  const image = await prisma.productImage.findFirst({
    where: { id: imageId, productId },
    select: {
      id: true,
      embeddingStatus: true,
      pendingImageUrl: true,
    },
  });
  if (!image) throwImageNotFound();
  if (image.embeddingStatus !== 'FAILED' || image.pendingImageUrl !== null) {
    throw new AppError(
      409,
      'EMBEDDING_RETRY_NOT_ALLOWED',
      'Only a failed new image without an active embedding can be retried.'
    );
  }

  const result = await retryFailedImageEmbedding({
    productImageId: imageId,
    triggeredByAdminId,
  });

  return {
    historyId: result.historyId,
    embeddingStatus: 'PROCESSING',
  };
}

export async function updateAdminProductWithImages(
  productId,
  data,
  mutation,
  triggeredByAdminId
) {
  const admin = await prisma.account.findFirst({
    where: { id: triggeredByAdminId, role: 'ADMIN', status: 'ACTIVE' },
    select: { id: true, fullName: true },
  });
  if (!admin) throw new AppError(403, 'ADMIN_ACCOUNT_INVALID', 'Active Admin account is required.');

  const { stagedKeys, finalized, allFinalized, tryOnUrl } = await finalizeProductUploads(mutation.uploads, mutation.tryOn);
  let committed = false;
  let replacedTryOnUrl = null;
  let deletedImages = [];
  let auditData = null;
  const newImageIds = [];
  const replacementJobs = [];

  try {
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT id FROM products WHERE id = ${productId}::uuid FOR UPDATE
      `;
      const existingProduct = await tx.product.findUnique({
        where: { id: productId },
        select: {
          id: true,
          productCode: true,
          name: true,
          description: true,
          categoryId: true,
          teamId: true,
          seasonId: true,
          shirtType: true,
          price: true,
          unit: true,
          tryOnImageUrl: true,
          tryOnAnchors: true,
          tryOnEnabled: true,
        },
      });
      if (!existingProduct) {
        throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
      }

      const existingImages = await tx.$queryRaw`
        SELECT
          id,
          product_id AS "productId",
          image_url AS "imageUrl",
          pending_image_url AS "pendingImageUrl",
          pending_is_primary AS "pendingIsPrimary",
          is_primary AS "isPrimary",
          display_order AS "displayOrder",
          embedding_status::text AS "embeddingStatus"
        FROM product_images
        WHERE product_id = ${productId}::uuid
        FOR UPDATE
      `;
      const {
        primaryUpload,
        primaryExisting,
      } = validateImageMutations({
        existingImages,
        uploads: finalized,
        removeImageIds: mutation.removeImageIds,
        primaryImageId: mutation.primaryImageId,
      });

      const replacementUpload = finalized.find(
        (upload) => upload.metadata.replaceImageId
      );
      if (
        replacementUpload
        && existingImages.some((image) => image.pendingImageUrl !== null)
      ) {
        throw new AppError(
          409,
          'PRODUCT_REPLACEMENT_ALREADY_PROCESSING',
          'A product image replacement is already processing.'
        );
      }

      const currentPrimaryImages = existingImages.filter((image) => image.isPrimary);
      const isFirstImageUpload = existingImages.length === 0
        && currentPrimaryImages.length === 0
        && Boolean(primaryUpload);
      if (currentPrimaryImages.length !== 1 && !isFirstImageUpload) {
        throw new AppError(
          409,
          'PRODUCT_PRIMARY_IMAGE_INVALID',
          'The Product must have exactly one current primary image.'
        );
      }
      const currentPrimaryId = currentPrimaryImages[0]?.id ?? null;
      const removesCurrentPrimary = currentPrimaryId !== null
        && mutation.removeImageIds.includes(currentPrimaryId);
      if (
        removesCurrentPrimary
        && (!primaryExisting || primaryUpload)
      ) {
        throw new AppError(
          409,
          'IMAGE_OPERATION_CONFLICT',
          'The current primary cannot be removed while a new primary is still processing.'
        );
      }

      const newUploadCount = finalized.filter(
        (upload) => !upload.metadata.replaceImageId
      ).length;
      if (
        existingImages.length + newUploadCount - mutation.removeImageIds.length
        < 1
      ) {
        throw new AppError(
          409,
          'PRODUCT_REQUIRES_IMAGE',
          'A product must retain at least one image.'
        );
      }

      if (primaryExisting && !removesCurrentPrimary) {
        await embeddingRepository.setPrimaryImageInTransaction(tx, {
          productId,
          productImageId: primaryExisting.id,
        });
      } else if (primaryUpload) {
        await tx.productImage.updateMany({
          where: { productId, pendingIsPrimary: true },
          data: { pendingIsPrimary: null },
        });
      }

      if (Object.keys(data).length) {
        await updateProductMetadataInTransaction(tx, productId, data);
      }

      let tryOnState = null;
      if (mutation.tryOn) {
        tryOnState = nextTryOnState(existingProduct, mutation.tryOn, tryOnUrl);
        await tx.product.update({ where: { id: productId }, data: toTryOnColumns(tryOnState) });
        if (existingProduct.tryOnImageUrl !== tryOnState.tryOnImageUrl) {
          replacedTryOnUrl = existingProduct.tryOnImageUrl;
        }
      }

      const maxDisplayOrder = existingImages.reduce(
        (maximum, image) => Math.max(maximum, image.displayOrder),
        -1
      );
      let nextDisplayOrder = maxDisplayOrder + 1;
      for (const upload of finalized) {
        if (upload.metadata.replaceImageId) continue;

        const id = randomUUID();
        await tx.productImage.create({
          data: {
            id,
            productId,
            imageUrl: upload.imageUrl,
            pendingIsPrimary:
              !isFirstImageUpload
              && primaryUpload?.metadata.clientId === upload.metadata.clientId
                ? true
                : null,
            isPrimary: isFirstImageUpload
              && primaryUpload?.metadata.clientId === upload.metadata.clientId,
            displayOrder: nextDisplayOrder,
            embeddingStatus: 'PENDING',
          },
        });
        nextDisplayOrder += 1;
        newImageIds.push(id);
      }

      for (const upload of finalized) {
        if (!upload.metadata.replaceImageId) continue;
        const makePrimary =
          primaryUpload?.metadata.clientId === upload.metadata.clientId;
        replacementJobs.push(
          await embeddingRepository.reserveReplacementInTransaction(tx, {
            productImageId: upload.metadata.replaceImageId,
            pendingImageKey: upload.storageKey,
            triggeredByAdminId,
            pendingIsPrimary: makePrimary,
          })
        );
      }

      if (mutation.removeImageIds.length) {
        deletedImages = await embeddingRepository.deleteProductImagesInTransaction(
          tx,
          {
            productId,
            productImageIds: mutation.removeImageIds,
            replacementPrimaryImageId: removesCurrentPrimary
              ? primaryExisting.id
              : undefined,
          }
        );
      }

      const metadataFields = Object.keys(data).filter(
        (field) => existingProduct[field] !== data[field]
      );
      const addedImageCount = finalized.filter(
        (upload) => !upload.metadata.replaceImageId
      ).length;
      const replacedImageIds = finalized
        .filter((upload) => upload.metadata.replaceImageId)
        .map((upload) => upload.metadata.replaceImageId);
      const primaryChanged = mutation.primaryImageId !== undefined
        && mutation.primaryImageId !== currentPrimaryId;
      if (
        metadataFields.length
        || addedImageCount
        || replacedImageIds.length
        || mutation.removeImageIds.length
        || primaryChanged
        || tryOnState
      ) {
        auditData = {
          actorAccountId: admin.id,
          actorNameSnapshot: admin.fullName,
          action: 'ADMIN_PRODUCT_UPDATED',
          entityType: 'PRODUCT',
          entityId: productId,
          entityLabelSnapshot: existingProduct.productCode,
          result: 'SUCCESS',
          oldData: {
            metadata: Object.fromEntries(metadataFields.map((field) => [field, existingProduct[field]])),
            imageIds: existingImages.map((image) => image.id),
            primaryImageId: currentPrimaryId,
            ...(tryOnState ? { tryOnEnabled: existingProduct.tryOnEnabled } : {}),
          },
          newData: {
            metadata: Object.fromEntries(metadataFields.map((field) => [field, data[field]])),
            imageChanges: {
              addedImageCount,
              addedImageIds: newImageIds,
              replacedImageIds,
              removedImageIds: mutation.removeImageIds,
              primaryImageId: mutation.primaryImageId ?? currentPrimaryId,
            },
            ...(tryOnState ? { tryOnEnabled: tryOnState.tryOnEnabled, tryOnImageChanged: existingProduct.tryOnImageUrl !== tryOnState.tryOnImageUrl } : {}),
          },
        };
      }
    });
    committed = true;

    if (auditData) await notificationEvents.writeAuditLog(auditData);
    if (replacedTryOnUrl) await imageStorage.deleteTryOnImage(replacedTryOnUrl);

    let cleanupError;
    try {
      if (deletedImages.length) {
        await cleanupDeletedProductImages(deletedImages);
      }
    } catch (error) {
      cleanupError = error;
    }

    let productDetails;
    let productReadError;
    try {
      productDetails = await getAdminProductById(productId);
    } catch (error) {
      productReadError = error;
    }

    const schedulingErrors = [];
    for (const job of replacementJobs) {
      try {
        await scheduleProductImageEmbedding(job);
      } catch (error) {
        schedulingErrors.push(error);
        console.error('Reserved Product image embedding did not start.', {
          productImageId: job.productImageId,
          historyId: job.historyId,
          errorCode: getSafeErrorCode(error),
        });
      }
    }

    for (const productImageId of newImageIds) {
      try {
        await startNewImageEmbedding({ productImageId, triggeredByAdminId });
      } catch (error) {
        schedulingErrors.push(error);
        console.error('New Product image embedding did not start.', {
          productImageId,
          errorCode: getSafeErrorCode(error),
        });
      }
    }

    if (cleanupError) throw cleanupError;
    if (productReadError) throw productReadError;
    if (schedulingErrors.length) {
      throw new AppError(
        503,
        'IMAGE_EMBEDDING_SCHEDULING_FAILED',
        'Product images were saved, but one or more embedding tasks could not be scheduled.'
      );
    }
    return productDetails;
  } catch (error) {
    if (!committed) {
      await cleanupFinalizedUploads(allFinalized, stagedKeys);
    }
    throw error;
  }
}


export async function createAdminProductWithImages(
  data,
  uploads,
  triggeredByAdminId,
  tryOn = null
) {
  const { stagedKeys, finalized, allFinalized, tryOnUrl } = await finalizeProductUploads(uploads, tryOn);
  let committed = false;
  const newImageIds = [];

  try {
    const admin = await prisma.account.findFirst({
      where: { id: triggeredByAdminId, role: 'ADMIN', status: 'ACTIVE' },
      select: { id: true, fullName: true },
    });
    if (!admin) {
      throw new AppError(403, 'ADMIN_ACCOUNT_INVALID', 'Active Admin account is required.');
    }

    const createdProduct = await prisma.$transaction(async (tx) => {
      const [category, team, season] = await Promise.all([
        tx.category.findFirst({
          where: { id: data.categoryId, status: 'ACTIVE' },
          select: { id: true },
        }),
        tx.team.findFirst({
          where: { id: data.teamId, status: 'ACTIVE' },
          select: { id: true },
        }),
        data.seasonId
          ? tx.season.findFirst({
              where: { id: data.seasonId, status: 'ACTIVE' },
              select: { id: true },
            })
          : Promise.resolve(null),
      ]);

      if (!category) {
        throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Active category not found.');
      }
      if (!team) {
        throw new AppError(404, 'TEAM_NOT_FOUND', 'Active team not found.');
      }
      if (data.seasonId && !season) {
        throw new AppError(404, 'SEASON_NOT_FOUND', 'Active season not found.');
      }

      const product = await tx.product.create({
        data: {
          name: data.name,
          description: data.description ?? null,
          categoryId: data.categoryId,
          teamId: data.teamId,
          seasonId: data.seasonId ?? null,
          shirtType: data.shirtType,
          price: data.price,
          unit: data.unit,
          status: 'ACTIVE',
          ...(tryOn ? toTryOnColumns(nextTryOnState(null, tryOn, tryOnUrl)) : {}),
          variants: {
            create: data.variants.map((variant) => ({
              size: variant.size.trim().toUpperCase(),
              stockQuantity: variant.stockQuantity,
              status: 'ACTIVE',
            })),
          },
        },
        select: {
          id: true,
          productCode: true,
          variants: {
            select: { id: true, size: true, stockQuantity: true },
          },
        },
      });

      await tx.productImage.createMany({
        data: finalized.map((image) => ({
          productId: product.id,
          imageUrl: image.imageUrl,
          isPrimary: image.metadata.isPrimary === true,
          displayOrder: image.metadata.displayOrder,
          embeddingStatus: 'PENDING',
        })),
      });

      const initialStockAdjustments = product.variants
        .filter((variant) => variant.stockQuantity > 0)
        .map((variant) => ({
          variantId: variant.id,
          adminId: admin.id,
          orderId: null,
          sourceType: 'MANUAL',
          quantityBefore: 0,
          quantityAfter: variant.stockQuantity,
        }));
      if (initialStockAdjustments.length > 0) {
        await tx.inventoryAdjustment.createMany({
          data: initialStockAdjustments,
        });
      }

      const images = await tx.productImage.findMany({
        where: { productId: product.id },
        select: { id: true },
      });
      newImageIds.push(...images.map((image) => image.id));

      return {
        productId: product.id,
        productCode: product.productCode,
        name: data.name,
        variantCount: product.variants.length,
        imageCount: images.length,
      };
    });

    const productId = createdProduct.productId;
    committed = true;

    await notificationEvents.writeAuditLog({
      actorAccountId: admin.id,
      actorNameSnapshot: admin.fullName,
      action: 'ADMIN_PRODUCT_CREATED',
      entityType: 'PRODUCT',
      entityId: productId,
      entityLabelSnapshot: createdProduct.productCode,
      result: 'SUCCESS',
      newData: {
        productCode: createdProduct.productCode,
        name: createdProduct.name,
        variantCount: createdProduct.variantCount,
        imageCount: createdProduct.imageCount,
      },
    });

    const productDetails = await getAdminProductById(productId);

    const schedulingErrors = [];
    for (const productImageId of newImageIds) {
      try {
        await startNewImageEmbedding({
          productImageId,
          triggeredByAdminId,
        });
      } catch (error) {
        schedulingErrors.push(error);
        console.error('New Product image embedding did not start.', {
          productImageId,
          errorCode: getSafeErrorCode(error),
        });
      }
    }

    if (schedulingErrors.length > 0) {
      throw new AppError(
        503,
        'IMAGE_EMBEDDING_SCHEDULING_FAILED',
        'Product was created, but one or more image embedding tasks could not be scheduled.'
      );
    }

    return productDetails;
  } catch (error) {
    if (!committed) {
      await cleanupFinalizedUploads(allFinalized, stagedKeys);
    }
    throw error;
  }
}
