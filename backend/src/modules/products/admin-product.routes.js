import express from 'express';

import {
  validateQuery,
  validateParams,
  validateBody,
} from '../../middlewares/validate.middleware.js';

import { csrfProtection } from '../../middlewares/csrf.middleware.js';

import {
  adminProductListQuerySchema,
  adminProductIdParamsSchema,
  updateAdminProductSchema,
} from './admin-product.validation.js';

import {
  listAdminProductsController,
  getAdminProductController,
  updateAdminProductController,
} from './admin-product.controller.js';

const router = express.Router();

router.get(
  '/',
  validateQuery(adminProductListQuerySchema),
  listAdminProductsController
);

router.get(
  '/:productId',
  validateParams(adminProductIdParamsSchema),
  getAdminProductController
);

router.patch(
  '/:productId',
  csrfProtection,
  validateParams(adminProductIdParamsSchema),
  validateBody(updateAdminProductSchema),
  updateAdminProductController
);

export default router;