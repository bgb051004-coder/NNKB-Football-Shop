
import express from 'express';

import {
  listPublicProductsController,
  getPublicProductController,
  listRelatedProductsController,
  suggestPublicProductsController,
} from './public-product.controller.js';

import {
  publicProductListQuerySchema,
  publicProductIdParamsSchema,
  publicProductSuggestQuerySchema,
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

// Must stay before '/:productId' so "suggest" is not read as an ID.
router.get(
  '/suggest',
  validateQuery(publicProductSuggestQuerySchema),
  suggestPublicProductsController
);

router.get(
  '/:productId/related',
  validateParams(publicProductIdParamsSchema),
  listRelatedProductsController
);

router.get(
  '/:productId',
  validateParams(publicProductIdParamsSchema),
  getPublicProductController
);

export default router;
