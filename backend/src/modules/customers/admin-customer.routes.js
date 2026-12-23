import express from 'express';
import { csrfProtection } from '../../middlewares/csrf.middleware.js';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../middlewares/validate.middleware.js';
import {
  adminCustomerIdParamsSchema,
  adminCustomerListQuerySchema,
  adminCustomerOrdersQuerySchema,
  updateAdminCustomerStatusSchema,
} from './admin-customer.validation.js';
import {
  getAdminCustomerController,
  listAdminCustomerOrdersController,
  listAdminCustomersController,
  updateAdminCustomerStatusController,
} from './admin-customer.controller.js';

const router = express.Router();

router.get('/', validateQuery(adminCustomerListQuerySchema), listAdminCustomersController);
router.get(
  '/:customerId/orders',
  validateParams(adminCustomerIdParamsSchema),
  validateQuery(adminCustomerOrdersQuerySchema),
  listAdminCustomerOrdersController
);
router.get(
  '/:customerId',
  validateParams(adminCustomerIdParamsSchema),
  getAdminCustomerController
);
router.patch(
  '/:customerId/status',
  csrfProtection,
  validateParams(adminCustomerIdParamsSchema),
  validateBody(updateAdminCustomerStatusSchema),
  updateAdminCustomerStatusController
);

export default router;
