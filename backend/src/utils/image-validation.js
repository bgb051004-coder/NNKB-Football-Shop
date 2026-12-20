
import path from 'node:path';
import { fileTypeFromBuffer } from 'file-type';
import sharp from 'sharp';
import { AppError } from '../utils/app-error.js';

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 40_000_000;

const ALLOWED_FORMATS = {
  jpg: {
    mime: 'image/jpeg',
    detectedExtension: 'jpg',
    sharpFormat: 'jpeg',
  },
  jpeg: {
    mime: 'image/jpeg',
    detectedExtension: 'jpg',
    sharpFormat: 'jpeg',
  },
  png: {
    mime: 'image/png',
    detectedExtension: 'png',
    sharpFormat: 'png',
  },
};

export async function validateProductImage(file) {
  if (!file?.buffer || !Buffer.isBuffer(file.buffer)) {
    throw new AppError(400, 'INVALID_IMAGE', 'Image file is required.');
  }

  if (
    file.buffer.length > MAX_IMAGE_SIZE
    || (file.size !== undefined && file.size > MAX_IMAGE_SIZE)
  ) {
    throw new AppError(
      413,
      'IMAGE_TOO_LARGE',
      'Image must not exceed 10 MB.'
    );
  }

  if (
    typeof file.originalname !== 'string'
    || !file.originalname.trim()
  ) {
    throw new AppError(
        400,
        'INVALID_IMAGE_NAME',
        'Image filename is invalid.'
    );
  }

  const extension = path.extname(file.originalname)
    .slice(1)
    .toLowerCase();

  const expectedFormat = ALLOWED_FORMATS[extension];

  if (!expectedFormat) {
    throw new AppError(
      400,
      'UNSUPPORTED_IMAGE_FORMAT',
      'Only JPG, JPEG and PNG images are allowed.'
    );
  }

  if (file.mimetype !== expectedFormat.mime) {
    throw new AppError(
      400,
      'INVALID_IMAGE_MIME',
      'Image MIME type does not match its extension.'
    );
  }

  const detectedType = await fileTypeFromBuffer(file.buffer);

  if (!detectedType || detectedType.mime !== expectedFormat.mime) {
    throw new AppError(
      400,
      'INVALID_IMAGE_SIGNATURE',
      'Image content does not match its declared format.'
    );
  }

  let metadata;

  try {
    const image = sharp(file.buffer, {
      failOn: 'error',
      limitInputPixels: MAX_IMAGE_PIXELS,
      animated: false,
    });

    metadata = await image.metadata();

    if (
      metadata.format !== expectedFormat.sharpFormat
      || !metadata.width
      || !metadata.height
      || metadata.width * metadata.height > MAX_IMAGE_PIXELS
    ) {
      throw new Error('Unsupported image dimensions or format.');
    }

    // Force Sharp to decode the image, not only read its metadata.
    await sharp(file.buffer, {
      failOn: 'error',
      limitInputPixels: MAX_IMAGE_PIXELS,
      animated: false,
    })
      .resize({
        width: 1,
        height: 1,
        fit: 'inside',
      })
      .toBuffer();
  } catch {
    throw new AppError(
      400,
      'INVALID_IMAGE_CONTENT',
      'Image file is corrupted or cannot be decoded.'
    );
  }

  return {
    extension: expectedFormat.detectedExtension,
    mimeType: expectedFormat.mime,
    width: metadata.width,
    height: metadata.height,
  };
}
