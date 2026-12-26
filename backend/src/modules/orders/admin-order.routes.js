import express from 'express';
import { csrfProtection } from '../../middlewares/csrf.middleware.js';
import { validateBody, validateParams, validateQuery } from '../../middlewares/validate.middleware.js';
import {
  adminCancelOrderSchema,
  adminDeliveryFailureSchema,
  adminOrderIdParamsSchema,
  confirmAdminBankTransferSchema,
  listAdminOrdersQuerySchema,
  rejectAdminOrderSchema,
} from './admin-order.validation.js';
import {
  cancelAdminOrderController,
  getAdminOrderController,
  listAdminOrdersController,
  confirmAdminCODPaymentController,
  confirmAdminBankTransferPaymentController,
  confirmAdminOrderController,
  deliverAdminOrderController,
  recordAdminDeliveryFailureController,
  rejectAdminOrderController,
  shipAdminOrderController,
} from './admin-order.controller.js';

const router = express.Router();
const params = validateParams(adminOrderIdParamsSchema);

router.get('/', validateQuery(listAdminOrdersQuerySchema), listAdminOrdersController);
router.get('/:orderId', params, getAdminOrderController);

router.post('/:orderId/reject', csrfProtection, params, validateBody(rejectAdminOrderSchema), rejectAdminOrderController);
router.post('/:orderId/confirm', csrfProtection, params, confirmAdminOrderController);
router.post('/:orderId/ship', csrfProtection, params, shipAdminOrderController);
router.post('/:orderId/deliver', csrfProtection, params, deliverAdminOrderController);
router.post('/:orderId/delivery-failures', csrfProtection, params, validateBody(adminDeliveryFailureSchema), recordAdminDeliveryFailureController);
router.post('/:orderId/cancel', csrfProtection, params, validateBody(adminCancelOrderSchema), cancelAdminOrderController);
router.post('/:orderId/confirm-payment', csrfProtection, params, confirmAdminCODPaymentController);\nrouter.post('/:orderId/confirm-bank-transfer', csrfProtection, params, validateBody(confirmAdminBankTransferSchema), confirmAdminBankTransferPaymentController);

export default router;
