import { z } from 'zod';
import { AppError } from '../../utils/app-error.js';
import { validateProductImage } from '../../utils/image-validation.js';
import { readTryOnChange } from './product-try-on.js';
import {
  adminProductMetadataSchema,
  updateAdminProductSchema,
  adminProductCreateSchema,
  adminProductCreateImageMetadataSchema,
} from './admin-product.validation.js';

const uuidSchema = z.uuid();

const paginationFields = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number()
    .int()
    .refine((value) => [10, 15].includes(value), {
      message: 'Limit must be 10 or 15.',
    })
    .default(10),
};

export const adminProductImagesQuerySchema = z.object({
  ...paginationFields,
  embeddingStatus: z.enum([
    'PENDING',
    'PROCESSING',
    'SUCCESS',
    'FAILED',
  ]).optional(),
}).strict();

export const adminProductImageParamsSchema = z.object({
  productId: uuidSchema,
  imageId: uuidSchema,
}).strict();

export const adminEmbeddingHistoryQuerySchema = z.object({
  ...paginationFields,
}).strict();

const imageMetadataItemSchema = z.object({
  clientId: z.string().trim().min(1).max(100),
  replaceImageId: uuidSchema.optional(),
}).strict();

const imageOperationsSchema = z.object({
  imageMetadata: z.array(imageMetadataItemSchema).max(10).optional(),
  removeImageIds: z.array(uuidSchema).default([]),
  primaryImageId: z.string().trim().min(1).max(100).optional(),
}).strict();

function throwValidationError(error, fieldPrefix = '') {
  const isMalformedRequest = error.issues.some((issue) =>
    issue.code === 'invalid_type' || issue.code === 'unrecognized_keys'
  );
  const details = error.issues.map((issue) => ({
    field: [fieldPrefix, ...issue.path].filter(Boolean).join('.'),
    message: issue.message,
  }));

  throw new AppError(
    isMalformedRequest ? 400 : 422,
    isMalformedRequest ? 'BAD_REQUEST' : 'VALIDATION_ERROR',
    isMalformedRequest
      ? 'Request body contains invalid fields.'
      : 'Request data does not meet the required rules.',
    details
  );
}

function parseJsonField(body, fieldName) {
  if (body[fieldName] === undefined) return undefined;
  if (typeof body[fieldName] !== 'string') {
    throw new AppError(
      400,
      'BAD_REQUEST',
      `${fieldName} must be a JSON-encoded field.`
    );
  }

  try {
    return JSON.parse(body[fieldName]);
  } catch {
    throw new AppError(
      400,
      'BAD_REQUEST',
      `${fieldName} must contain valid JSON.`
    );
  }
}

function parseMultipartMetadata(body) {
  const metadata = { ...body };
  delete metadata.imageMetadata;
  delete metadata.removeImageIds;
  delete metadata.primaryImageId;

  if (typeof metadata.price === 'string' && metadata.price.trim() !== '') {
    metadata.price = Number(metadata.price);
  }
  if (metadata.seasonId === '') metadata.seasonId = null;

  const result = adminProductMetadataSchema.safeParse(metadata);
  if (!result.success) throwValidationError(result.error);
  return result.data;
}

export async function validateAdminProductPatchRequest(req, res, next) {
  try {
    if (!req.is('multipart/form-data')) {
      const result = updateAdminProductSchema.safeParse(req.body);
      if (!result.success) throwValidationError(result.error);

      req.validatedBody = result.data;
      req.validatedImageMutation = null;
      return next();
    }

    const body = { ...(req.body ?? {}) };
    const files = req.files ?? [];
    const tryOn = await readTryOnChange(body, req.tryOnFile);
    const metadata = parseMultipartMetadata(body);
    const rawImageMetadata = parseJsonField(body, 'imageMetadata');
    const rawRemoveImageIds = parseJsonField(body, 'removeImageIds');
    const result = imageOperationsSchema.safeParse({
      imageMetadata: rawImageMetadata,
      removeImageIds: rawRemoveImageIds,
      primaryImageId: body.primaryImageId,
    });
    if (!result.success) throwValidationError(result.error, 'images');

    const operations = result.data;
    if (files.length > 0 && operations.imageMetadata?.length !== files.length) {
      throw new AppError(
        422,
        'VALIDATION_ERROR',
        'imageMetadata must contain one entry for each uploaded image in the same order.',
        [{ field: 'imageMetadata', message: 'The file and metadata counts must match.' }]
      );
    }
    if (files.length === 0 && operations.imageMetadata !== undefined) {
      throw new AppError(
        422,
        'VALIDATION_ERROR',
        'imageMetadata requires uploaded image files.',
        [{ field: 'imageMetadata', message: 'No image files were uploaded.' }]
      );
    }
    if (!tryOn
      && files.length === 0
      && operations.removeImageIds.length === 0
      && operations.primaryImageId === undefined
      && Object.keys(metadata).length === 0) {
      throw new AppError(
        400,
        'BAD_REQUEST',
        'At least one Product field or image operation must be provided.'
      );
    }

    const clientIds = new Set();
    const replacementIds = new Set();
    for (const item of operations.imageMetadata ?? []) {
      if (clientIds.has(item.clientId)) {
        throw new AppError(
          422,
          'VALIDATION_ERROR',
          'clientId values must be unique within the request.',
          [{ field: 'imageMetadata.clientId', message: 'Duplicate clientId.' }]
        );
      }
      clientIds.add(item.clientId);

      if (item.replaceImageId) {
        if (replacementIds.has(item.replaceImageId)) {
          throw new AppError(
            422,
            'VALIDATION_ERROR',
            'Each existing image can be replaced only once per request.',
            [{ field: 'imageMetadata.replaceImageId', message: 'Duplicate replacement target.' }]
          );
        }
        replacementIds.add(item.replaceImageId);
      }
    }

    if (replacementIds.size > 1) {
      throw new AppError(
        422,
        'VALIDATION_ERROR',
        'Only one replacement can be requested for a Product at a time.',
        [{ field: 'imageMetadata.replaceImageId', message: 'At most one replacement is allowed.' }]
      );
    }

    if (new Set(operations.removeImageIds).size !== operations.removeImageIds.length) {
      throw new AppError(
        422,
        'VALIDATION_ERROR',
        'removeImageIds must not contain duplicates.',
        [{ field: 'removeImageIds', message: 'Duplicate image ID.' }]
      );
    }

    const replacementId = replacementIds.values().next().value;
    if (replacementId && operations.removeImageIds.includes(replacementId)) {
      throw new AppError(
        409,
        'IMAGE_OPERATION_CONFLICT',
        'An image cannot be replaced and removed in the same request.'
      );
    }

    if (
      operations.primaryImageId
      && operations.removeImageIds.includes(operations.primaryImageId)
    ) {
      throw new AppError(
        409,
        'IMAGE_OPERATION_CONFLICT',
        'The selected primary image cannot also be removed.'
      );
    }

    const validatedUploads = await Promise.all(files.map(async (file, index) => ({
      file,
      metadata: operations.imageMetadata[index],
      imageInfo: await validateProductImage(file),
    })));

    req.validatedBody = metadata;
    req.validatedImageMutation = {
      uploads: validatedUploads,
      removeImageIds: operations.removeImageIds,
      primaryImageId: operations.primaryImageId,
      tryOn,
    };
    return next();
  } catch (error) {
    return next(error);
  }
}


export async function validateAdminProductCreateRequest(req, res, next) {
  try {
    if (!req.is('multipart/form-data')) {
      throw new AppError(
        400,
        'BAD_REQUEST',
        'Product creation requires multipart/form-data with at least one image.'
      );
    }

    const body = { ...(req.body ?? {}) };
    const files = req.files ?? [];
    const tryOn = await readTryOnChange(body, req.tryOnFile);
    const rawVariants = parseJsonField(body, 'variants');
    const rawImageMetadata = parseJsonField(body, 'imageMetadata');
    delete body.variants;
    delete body.imageMetadata;

    if (typeof body.price === 'string' && body.price.trim() !== '') {
      body.price = Number(body.price);
    }
    if (body.seasonId === '') body.seasonId = null;

    const metadataResult = adminProductCreateSchema.safeParse({
      ...body,
      variants: rawVariants,
    });
    if (!metadataResult.success) throwValidationError(metadataResult.error);

    if (files.length === 0) {
      throw new AppError(
        422,
        'VALIDATION_ERROR',
        'At least one Product image is required.',
        [{ field: 'images', message: 'Upload at least one image.' }]
      );
    }

    const imageMetadata = rawImageMetadata === undefined
      ? files.map((file, index) => ({
          clientId: `upload-${index + 1}`,
          displayOrder: index,
          isPrimary: index === 0,
        }))
      : rawImageMetadata;

    const imageMetadataResult =
      adminProductCreateImageMetadataSchema.safeParse(imageMetadata);
    if (!imageMetadataResult.success) {
      throwValidationError(imageMetadataResult.error, 'imageMetadata');
    }
    if (imageMetadataResult.data.length !== files.length) {
      throw new AppError(
        422,
        'VALIDATION_ERROR',
        'imageMetadata must contain one entry for each uploaded image in the same order.',
        [{ field: 'imageMetadata', message: 'The file and metadata counts must match.' }]
      );
    }
    if (new Set(imageMetadataResult.data.map((item) => item.clientId)).size
      !== imageMetadataResult.data.length) {
      throw new AppError(
        422,
        'VALIDATION_ERROR',
        'Image clientId values must be unique.',
        [{ field: 'imageMetadata.clientId', message: 'Duplicate clientId.' }]
      );
    }
    if (imageMetadataResult.data.filter((item) => item.isPrimary === true).length > 1) {
      throw new AppError(
        422,
        'VALIDATION_ERROR',
        'Only one uploaded image can be primary.',
        [{ field: 'imageMetadata', message: 'Multiple primary images were selected.' }]
      );
    }

    const normalizedImageMetadata = imageMetadataResult.data.map((item, index) => ({
      ...item,
      displayOrder: item.displayOrder ?? index,
      isPrimary: item.isPrimary ?? (
        imageMetadataResult.data.every((candidate) => candidate.isPrimary !== true)
          && index === 0
      ),
    }));

    req.validatedBody = metadataResult.data;
    req.validatedTryOn = tryOn;
    req.validatedProductImages = await Promise.all(files.map(async (file, index) => ({
      file,
      metadata: normalizedImageMetadata[index],
      imageInfo: await validateProductImage(file),
    })));
    return next();
  } catch (error) {
    return next(error);
  }
}
