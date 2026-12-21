import express from 'express';
import { csrfProtection } from '../../middlewares/csrf.middleware.js';
import {
  validateBody,
  validateParams,
} from '../../middlewares/validate.middleware.js';
import {
  adminOrderIdParamsSchema,
  rejectAdminOrderSchema,
} from './admin-order.validation.js';
import { rejectAdminOrderController } from './admin-order.controller.js';

const router = express.Router();

router.post(
  '/:orderId/reject',
  csrfProtection,
  validateParams(adminOrderIdParamsSchema),
  validateBody(rejectAdminOrderSchema),
  rejectAdminOrderController
);

export default router;
