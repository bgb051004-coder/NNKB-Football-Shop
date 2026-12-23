
import multer from 'multer';
import { AppError } from '../utils/app-error.js';
import { recordCriticalSystemFailure } from '../modules/notifications/security-events.service.js';

function getSafeErrorName(error, fallback = 'Error') {
  return typeof error?.name === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(error.name)
    ? error.name
    : fallback;
}

function getSafeErrorCode(error) {
  return typeof error?.code === 'string' && /^[A-Z0-9_]{1,80}$/.test(error.code)
    ? error.code
    : 'UNKNOWN';
}

export async function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const errorStatus = Number(error?.status ?? error?.statusCode ?? 500);
  if (errorStatus >= 500) {
    try {
      await recordCriticalSystemFailure(req, error);
    } catch (monitoringError) {
      console.error('Critical failure monitoring could not complete.', {
        errorName: getSafeErrorName(monitoringError),
        errorCode: getSafeErrorCode(monitoringError),
      });
    }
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
    req.originalUrl?.startsWith('/api/v1/orders') ||
    req.originalUrl?.startsWith('/api/v1/cart') ||
    req.originalUrl?.startsWith('/api/v1/customers') ||
    req.originalUrl?.startsWith('/api/v1/coupons') ||
    req.originalUrl?.startsWith('/api/v1/admin') ||
    isPublicCatalogRequest ||
    isPublicProductRequest;

  if (error instanceof AppError) {
    if (error.status >= 500) {
      console.error('Backend application failure.', {
        errorName: getSafeErrorName(error, 'AppError'),
        errorCode: getSafeErrorCode(error),
        status: error.status,
      });
    }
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
    const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;

    const messages = {
      LIMIT_FILE_SIZE: 'Image must not exceed 10 MB.',
      LIMIT_FILE_COUNT: 'No more than 10 images are allowed per request.',
      LIMIT_UNEXPECTED_FILE: 'Unexpected image field.',
    };

    return res.status(status).json({
      success: false,
      error: {
        code: error.code,
        message: messages[error.code] || 'Invalid image upload.',
        details: [],
      },
    });
  }

  if (error.message === 'Only JPG, JPEG and PNG images are supported.') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_IMAGE_TYPE',
        message: error.message,
        details: [],
      },
    });
  }

  if (
    (error.status === 404 || error.statusCode === 404) &&
    error.expose === true
  ) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'RESOURCE_NOT_FOUND',
        message: 'Requested resource was not found.',
        details: [],
      },
    });
  }
  console.error('Unhandled backend error.', {
    errorName: getSafeErrorName(error),
    errorCode: getSafeErrorCode(error),
    status: errorStatus,
  });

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
