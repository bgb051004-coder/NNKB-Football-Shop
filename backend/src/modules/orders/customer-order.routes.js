import express from 'express';
import { authenticate } from '../../middlewares/authenticate.middleware.js';
import { authorize } from '../../middlewares/authorize.middleware.js';
import { csrfProtection } from '../../middlewares/csrf.middleware.js';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../middlewares/validate.middleware.js';
import { AppError } from '../../utils/app-error.js';
import {
  cancelCustomerOrderSchema,
  createCustomerOrderSchema,
  customerOrderIdParamsSchema,
  idempotencyKeySchema,
  listCustomerOrdersQuerySchema,
} from './customer-order.validation.js';
import {
  cancelCustomerOrderController,
  createCustomerOrderController,
  getCustomerOrderController,
  getCustomerOrderStatusHistoryController,
  listCustomerOrdersController,
  reportCustomerBankTransferController,
} from './customer-order.controller.js';

const router = express.Router();

router.use(authenticate, authorize('CUSTOMER'));

router.get(
  '/',
  validateQuery(listCustomerOrdersQuerySchema),
  listCustomerOrdersController
);

router.get(
  '/:orderId/status-history',
  validateParams(customerOrderIdParamsSchema),
  getCustomerOrderStatusHistoryController
);

router.get(
  '/:orderId',
  validateParams(customerOrderIdParamsSchema),
  getCustomerOrderController
);

router.post(
  '/',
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

router.post('/:orderId/report-transfer', csrfProtection, validateParams(customerOrderIdParamsSchema), reportCustomerBankTransferController);

router.post(
  '/:orderId/cancel',
  csrfProtection,
  validateParams(customerOrderIdParamsSchema),
  validateBody(cancelCustomerOrderSchema),
  cancelCustomerOrderController
);

export default router;
