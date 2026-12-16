import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { authenticate } from '../../middlewares/authenticate.middleware.js';
import { csrfProtection } from '../../middlewares/csrf.middleware.js';
import { validateBody } from '../../middlewares/validate.middleware.js';
import { AppError } from '../../utils/app-error.js';
import {
  getCsrfToken,
  getCurrentAccount,
  login,
  logout,
  register,
  updatePassword,
} from './auth.controller.js';
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
} from './auth.validation.js';

const router = express.Router();

const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler(req, res, next) {
    return next(new AppError(
      429,
      'RATE_LIMIT_EXCEEDED',
      'Too many login attempts. Please try again later.'
    ));
  },
});

router.get('/csrf', getCsrfToken);
router.post('/register', csrfProtection, validateBody(registerSchema), register);
router.post(
  '/login',
  loginRateLimit,
  csrfProtection,
  validateBody(loginSchema),
  login
);
router.post('/logout', csrfProtection, logout);
router.get('/me', authenticate, getCurrentAccount);
router.patch(
  '/password',
  authenticate,
  csrfProtection,
  validateBody(changePasswordSchema),
  updatePassword
);

export default router;
