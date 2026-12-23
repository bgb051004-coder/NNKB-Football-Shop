import { rateLimit } from 'express-rate-limit';

const WINDOW_MS = 60 * 1000;
const REQUEST_LIMIT = 5;

const rateLimitMessage = {
  success: false,
  message: 'Too many visual search requests. Please try again in one minute.',
};

// Every caller, including Guests and Customers, is limited by source IP.
export const visualSearchRateLimit = rateLimit({
  windowMs: WINDOW_MS,
  limit: REQUEST_LIMIT,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: rateLimitMessage,
});

// Signed-in Customers also have an independent account-level limit.
// The IP limiter above remains active, so changing IP does not bypass
// the account limit and sharing an IP does not merge account quotas.
export const visualSearchCustomerRateLimit = rateLimit({
  windowMs: WINDOW_MS,
  limit: REQUEST_LIMIT,
  keyGenerator: (req) => `customer:${req.account.id}`,
  skip: (req) => req.account?.role !== 'CUSTOMER',
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: rateLimitMessage,
});
