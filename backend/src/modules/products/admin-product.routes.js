import express from 'express';

import {
  validateQuery,
  validateParams,
} from '../../middlewares/validate.middleware.js';

import { csrfProtection } from '../../middlewares/csrf.middleware.js';
import { uploadProductImages } from '../../middlewares/product-image-upload.middleware.js';

import {
  adminProductListQuerySchema,
  adminProductIdParamsSchema,
} from './admin-product.validation.js';
import {
  adminEmbeddingHistoryQuerySchema,
  adminProductImageParamsSchema,
  adminProductImagesQuerySchema,
  validateAdminProductPatchRequest,
} from './admin-product-image.validation.js';

import {
  listAdminProductsController,
  getAdminProductController,
  updateAdminProductController,
  listAdminProductImagesController,
  getAdminProductImageHistoryController,
  retryAdminProductImageEmbeddingController,
} from './admin-product.controller.js';

const router = express.Router();

router.get(
  '/',
  validateQuery(adminProductListQuerySchema),
  listAdminProductsController
);

router.get(
  '/:productId/images',
  validateParams(adminProductIdParamsSchema),
  validateQuery(adminProductImagesQuerySchema),
  listAdminProductImagesController
);

router.get(
  '/:productId/images/:imageId/embedding-history',
  validateParams(adminProductImageParamsSchema),
  validateQuery(adminEmbeddingHistoryQuerySchema),
  getAdminProductImageHistoryController
);

router.post(
  '/:productId/images/:imageId/embedding-retry',
  csrfProtection,
  validateParams(adminProductImageParamsSchema),
  retryAdminProductImageEmbeddingController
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
  uploadProductImages,
  validateAdminProductPatchRequest,
  updateAdminProductController
);

export default router;