import { rateLimit } from 'express-rate-limit';
import { AppError } from '../utils/app-error.js';

// Order codes are sequential, so the limit is what stops a caller from trying
// many phone numbers against a known code.
export const orderTrackingRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler(req, res, next) {
    return next(new AppError(
      429,
      'RATE_LIMIT_EXCEEDED',
      'Too many order tracking requests. Please try again in one minute.'
    ));
  },
});
