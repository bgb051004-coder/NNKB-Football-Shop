
import express from 'express';
import { listPublicProductTryOnAssetsController } from '../try-on-assets/try-on-asset.controller.js';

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

import { tryOnProductParamsSchema } from '../try-on-assets/try-on-asset.validation.js';

const router = express.Router();

router.get(
  '/',
  validateQuery(publicProductListQuerySchema),
  listPublicProductsController
);

router.get(
  '/:productId/try-on-assets',
  validateParams(tryOnProductParamsSchema),
  listPublicProductTryOnAssetsController
);

router.get(
  '/:productId',
  validateParams(publicProductIdParamsSchema),
  getPublicProductController
);

export default router;
