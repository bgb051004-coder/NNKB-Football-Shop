
import express from 'express';

import {
  listPublicProductsController,
  getPublicProductController,
} from './public-product.controller.js';

import {
  publicProductListQuerySchema,
  publicProductIdParamsSchema,
} from './public-product.validation.js';

import {
  validateQuery,
  validateParams,
} from '../../middlewares/validate.middleware.js';

const router = express.Router();

router.get(
  '/',
  validateQuery(publicProductListQuerySchema),
  listPublicProductsController
);

router.get(
  '/:productId',
  validateParams(publicProductIdParamsSchema),
  getPublicProductController
);

export default router;
