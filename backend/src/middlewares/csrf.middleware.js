import { timingSafeEqual } from 'node:crypto';
import { frontendOrigin } from '../config/cors.js';
import { AppError } from '../utils/app-error.js';

function isAllowedRequestOrigin(req) {
  const origin = req.get('origin');
  const referer = req.get('referer');
  const values = [origin, referer].filter(Boolean);

  if (values.length === 0) {
    return false;
  }

  return values.every((value) => {
    try {
      return new URL(value).origin === frontendOrigin;
    } catch {
      return false;
    }
  });
}

export function csrfProtection(req, res, next) {
  if (!isAllowedRequestOrigin(req)) {
    return next(new AppError(
      403,
      'ORIGIN_NOT_ALLOWED',
      'Request origin is not allowed.'
    ));
  }

  const expectedToken = req.session?.csrfToken;
  const suppliedToken = req.get('X-CSRF-Token');

  if (
    typeof expectedToken !== 'string' ||
    typeof suppliedToken !== 'string'
  ) {
    return next(new AppError(
      403,
      'CSRF_TOKEN_INVALID',
      'A valid CSRF token is required.'
    ));
  }

  const expectedBuffer = Buffer.from(expectedToken, 'utf8');
  const suppliedBuffer = Buffer.from(suppliedToken, 'utf8');

  if (
    expectedBuffer.length === 0 ||
    expectedBuffer.length !== suppliedBuffer.length ||
    !timingSafeEqual(expectedBuffer, suppliedBuffer)
  ) {
    return next(new AppError(
      403,
      'CSRF_TOKEN_INVALID',
      'A valid CSRF token is required.'
    ));
  }

  return next();
}
