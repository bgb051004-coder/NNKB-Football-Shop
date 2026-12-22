import express from 'express';
import { csrfProtection } from '../../middlewares/csrf.middleware.js';
import { validateBody, validateParams, validateQuery } from '../../middlewares/validate.middleware.js';
import {
  adminCancelOrderSchema,
  adminDeliveryFailureSchema,
  adminOrderIdParamsSchema,\n  listAdminOrdersQuerySchema,
  rejectAdminOrderSchema,
} from './admin-order.validation.js';
import {
  cancelAdminOrderController,\n  getAdminOrderController,\n  listAdminOrdersController,
  confirmAdminCODPaymentController,
  confirmAdminOrderController,
  deliverAdminOrderController,
  recordAdminDeliveryFailureController,
  rejectAdminOrderController,
  shipAdminOrderController,
} from './admin-order.controller.js';

const router = express.Router();
const params = validateParams(adminOrderIdParamsSchema);\n\nrouter.get('/', validateQuery(listAdminOrdersQuerySchema), listAdminOrdersController);\nrouter.get('/:orderId', params, getAdminOrderController);

router.post('/:orderId/reject', csrfProtection, params, validateBody(rejectAdminOrderSchema), rejectAdminOrderController);
router.post('/:orderId/confirm', csrfProtection, params, confirmAdminOrderController);
router.post('/:orderId/ship', csrfProtection, params, shipAdminOrderController);
router.post('/:orderId/deliver', csrfProtection, params, deliverAdminOrderController);
router.post('/:orderId/delivery-failures', csrfProtection, params, validateBody(adminDeliveryFailureSchema), recordAdminDeliveryFailureController);
router.post('/:orderId/cancel', csrfProtection, params, validateBody(adminCancelOrderSchema), cancelAdminOrderController);
router.post('/:orderId/confirm-payment', csrfProtection, params, confirmAdminCODPaymentController);

export default router;
