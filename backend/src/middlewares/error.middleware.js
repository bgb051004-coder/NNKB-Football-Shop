
import multer from 'multer';
import { AppError } from '../utils/app-error.js';

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const requestPath = req.path ?? req.originalUrl?.split('?')[0];
  const isPublicCatalogRequest = ['categories', 'teams', 'seasons'].some((resource) => {
    const resourcePath = `/api/v1/${resource}`;
    return requestPath === resourcePath || requestPath?.startsWith(`${resourcePath}/`);
  });
  const isPublicProductRequest =
    requestPath === '/api/v1/products' ||
    requestPath?.startsWith('/api/v1/products/');
  const isStructuredApiRequest =
    req.originalUrl?.startsWith('/api/v1/auth') ||
    req.originalUrl?.startsWith('/api/v1/admin') ||
    isPublicCatalogRequest ||
    isPublicProductRequest;

  if (error instanceof AppError) {
    return res.status(error.status).json({
      success: false,
      error: {
        code: error.code,
        message: error.message,
        details: error.details,
      },
    });
  }

  if (
    isStructuredApiRequest &&
    (error.type === 'entity.parse.failed' || error.type === 'entity.too.large')
  ) {
    const isPayloadTooLarge = error.type === 'entity.too.large';

    return res.status(isPayloadTooLarge ? 413 : 400).json({
      success: false,
      error: {
        code: isPayloadTooLarge ? 'PAYLOAD_TOO_LARGE' : 'BAD_REQUEST',
        message: isPayloadTooLarge
          ? 'Request body is too large.'
          : 'Request body must contain valid JSON.',
        details: [],
      },
    });
  }

  if (error instanceof multer.MulterError) {
    let message = 'Image upload failed.';

    if (error.code === 'LIMIT_FILE_SIZE') {
      message = 'Image must not exceed 10 MB.';
    } else if (error.code === 'LIMIT_FILE_COUNT') {
      message = 'Only one image is allowed.';
    } else if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      message = 'Unexpected image field.';
    }

    return res.status(400).json({
      success: false,
      message,
    });
  }

  if (
    error.message ===
    'Only JPG, JPEG and PNG images are supported.'
  ) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  console.error(error);

  if (isStructuredApiRequest) {
    return res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Internal server error.',
        details: [],
      },
    });
  }

  return res.status(500).json({
    success: false,
    message: 'Internal server error.',
  });
}
