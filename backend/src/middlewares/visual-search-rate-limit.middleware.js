
import { rateLimit } from 'express-rate-limit';

export const visualSearchRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,

  message: {
    success: false,
    message: 'Too many visual search requests. Please try again in one minute.',
  },
});
