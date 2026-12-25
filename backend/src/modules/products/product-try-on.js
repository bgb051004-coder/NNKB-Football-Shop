import { Prisma } from '@prisma/client';
import sharp from 'sharp';
import { z } from 'zod';
import { AppError } from '../../utils/app-error.js';
import { validateProductImage } from '../../utils/image-validation.js';

export const TRY_ON_MIN_LONG_EDGE = 800;
const MIN_GAP = 5;

const percent = z.number().min(0).max(100);
const point = z.object({ x: percent, y: percent }).strict();

// Percent of the image size. Left and right are the wearer's, so in a front view
// the left shoulder sits on the right side of the image.
export const tryOnAnchorsSchema = z.object({
  leftShoulder: point,
  rightShoulder: point,
  hem: point,
}).strict()
  .refine((value) => value.leftShoulder.x - value.rightShoulder.x >= MIN_GAP, {
    path: ['leftShoulder'],
    message: 'The left shoulder must be to the right of the right shoulder in the image.',
  })
  .refine((value) => value.hem.y - Math.max(value.leftShoulder.y, value.rightShoulder.y) >= MIN_GAP, {
    path: ['hem'],
    message: 'The hem must be below both shoulders.',
  });

const flag = z.enum(['true', 'false']).transform((value) => value === 'true');
const fieldsSchema = z.object({
  tryOnAnchors: tryOnAnchorsSchema.optional(),
  tryOnEnabled: flag.optional(),
  removeTryOnImage: flag.optional(),
});

export async function validateTryOnImage(file) {
  if (file.mimetype !== 'image/png' || !/\.png$/i.test(file.originalname ?? '')) {
    throw new AppError(422, 'TRY_ON_IMAGE_NOT_PNG', 'The try-on image must be a PNG file.');
  }
  const info = await validateProductImage(file);
  if (Math.max(info.width, info.height) < TRY_ON_MIN_LONG_EDGE) {
    throw new AppError(422, 'TRY_ON_IMAGE_TOO_SMALL', `The long edge of the try-on image must be at least ${TRY_ON_MIN_LONG_EDGE}px.`);
  }
  const { hasAlpha } = await sharp(file.buffer).metadata();
  if (!hasAlpha || (await sharp(file.buffer).stats()).isOpaque) {
    throw new AppError(422, 'TRY_ON_IMAGE_NOT_TRANSPARENT', 'The try-on image must have a transparent background.');
  }
  return info;
}

// Takes the try-on fields out of a multipart body. Returns null when the request has none.
export async function readTryOnChange(body, file) {
  const { tryOnAnchors, tryOnEnabled, removeTryOnImage } = body;
  delete body.tryOnAnchors;
  delete body.tryOnEnabled;
  delete body.removeTryOnImage;
  if (!file && [tryOnAnchors, tryOnEnabled, removeTryOnImage].every((value) => value === undefined)) return null;

  let anchors;
  if (tryOnAnchors !== undefined) {
    try {
      anchors = JSON.parse(tryOnAnchors);
    } catch {
      throw new AppError(400, 'BAD_REQUEST', 'tryOnAnchors must contain valid JSON.');
    }
  }
  const result = fieldsSchema.safeParse({ tryOnAnchors: anchors, tryOnEnabled, removeTryOnImage });
  if (!result.success) {
    throw new AppError(422, 'TRY_ON_FIELDS_INVALID', 'Try-on data is invalid.', result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    })));
  }
  return {
    anchors: result.data.tryOnAnchors,
    enabled: result.data.tryOnEnabled,
    remove: result.data.removeTryOnImage === true,
    upload: file ? { file, imageInfo: await validateTryOnImage(file), metadata: {}, isTryOn: true } : null,
  };
}

const EMPTY = { tryOnImageUrl: null, tryOnAnchors: null, tryOnEnabled: false };

// A new or removed image drops the old anchors and turns try-on off unless the request sets them again.
export function nextTryOnState(current, change, newImageUrl = null) {
  const before = current ?? EMPTY;
  const imageChanged = Boolean(newImageUrl) || change.remove;
  const tryOnImageUrl = newImageUrl ?? (change.remove ? null : before.tryOnImageUrl);
  const tryOnAnchors = change.anchors ?? (imageChanged ? null : before.tryOnAnchors);
  const tryOnEnabled = change.enabled ?? (imageChanged ? false : before.tryOnEnabled);

  if (!tryOnImageUrl && change.anchors) {
    throw new AppError(422, 'TRY_ON_INCOMPLETE', 'Anchor points need a try-on image.');
  }
  if (tryOnEnabled && !(tryOnImageUrl && tryOnAnchors)) {
    throw new AppError(422, 'TRY_ON_INCOMPLETE', 'Try-on needs an image and all three anchor points.');
  }
  return { tryOnImageUrl, tryOnAnchors: tryOnImageUrl ? tryOnAnchors : null, tryOnEnabled };
}

export const toTryOnColumns = (state) => ({ ...state, tryOnAnchors: state.tryOnAnchors ?? Prisma.DbNull });

export function toPublicTryOn(product) {
  return product.tryOnEnabled && product.tryOnImageUrl && product.tryOnAnchors
    ? { imageUrl: product.tryOnImageUrl, anchors: product.tryOnAnchors }
    : null;
}
