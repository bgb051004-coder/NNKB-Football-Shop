import express from 'express';
import { authenticate } from '../../middlewares/authenticate.middleware.js';
import { authorize } from '../../middlewares/authorize.middleware.js';
import { csrfProtection } from '../../middlewares/csrf.middleware.js';
import { validateBody } from '../../middlewares/validate.middleware.js';
import { AppError } from '../../utils/app-error.js';
import {
  createCustomerOrderSchema,
  idempotencyKeySchema,
} from './customer-order.validation.js';
import { createCustomerOrderController } from './customer-order.controller.js';

const router = express.Router();

router.post(
  '/',
  authenticate,
  authorize('CUSTOMER'),
  csrfProtection,
  (req, res, next) => {
    const parsed = idempotencyKeySchema.safeParse(req.get('Idempotency-Key'));
    if (!parsed.success) {
      return next(new AppError(422, 'IDEMPOTENCY_KEY_INVALID', 'A valid Idempotency-Key header is required.'));
    }
    req.idempotencyKey = parsed.data;
    return next();
  },
  validateBody(createCustomerOrderSchema),
  createCustomerOrderController
);

export default router;
