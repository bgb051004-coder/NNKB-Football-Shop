import express from 'express';

import {
  validateBody,
  validateQuery,
  validateParams,
} from '../../middlewares/validate.middleware.js';

import { csrfProtection } from '../../middlewares/csrf.middleware.js';
import { uploadProductImages } from '../../middlewares/product-image-upload.middleware.js';
import { uploadProductImportFile } from '../../middlewares/admin-product-import-upload.middleware.js';
import { adminProductExportQuerySchema } from './admin-product-import.validation.js';
import { importAdminProductsController, exportAdminProductsController } from './admin-product-import.controller.js';

import {
  adminProductStatusSchema,
  adminProductBulkDeleteSchema,
  adminProductBulkCopySchema,
  adminProductListQuerySchema,
  adminProductIdParamsSchema,
  adminProductStockSchema,
  adminProductVariantParamsSchema,
  adminProductVariantCreateSchema,
} from './admin-product.validation.js';
import {
  adminEmbeddingHistoryQuerySchema,
  adminProductImageParamsSchema,
  adminProductImagesQuerySchema,
  validateAdminProductPatchRequest,
  validateAdminProductCreateRequest,
} from './admin-product-image.validation.js';

import {
  listAdminProductsController,
  getAdminProductController,
  updateAdminProductController,
  adjustAdminProductVariantStockController,
  updateAdminProductStatusController,
  updateAdminProductVariantStatusController,
  createAdminProductVariantController,
  deleteAdminProductVariantController,
  listAdminProductImagesController,
  getAdminProductImageHistoryController,
  retryAdminProductImageEmbeddingController,
  createAdminProductController,
  bulkDeleteAdminProductsController,
  copyAdminProductController,
  bulkCopyAdminProductsController,
} from './admin-product.controller.js';

import {
  listAdminProductTryOnAssetsController,
  replaceAdminProductTryOnAssetsController,
} from '../try-on-assets/try-on-asset.controller.js';
import {
  tryOnProductParamsSchema,
  replaceProductTryOnAssetsSchema,
} from '../try-on-assets/try-on-asset.validation.js';

const router = express.Router();

router.post(
  '/',
  csrfProtection,
  uploadProductImages,
  validateAdminProductCreateRequest,
  createAdminProductController
);


router.post(
  '/import',
  csrfProtection,
  uploadProductImportFile,
  importAdminProductsController
);

router.get(
  '/export',
  validateQuery(adminProductExportQuerySchema),
  exportAdminProductsController
);

router.post(
  '/bulk-delete',
  csrfProtection,
  validateBody(adminProductBulkDeleteSchema),
  bulkDeleteAdminProductsController
);

router.post(
  '/bulk-copy',
  csrfProtection,
  validateBody(adminProductBulkCopySchema),
  bulkCopyAdminProductsController
);

router.post(
  '/:productId/copy',
  csrfProtection,
  validateParams(adminProductIdParamsSchema),
  copyAdminProductController
);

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

router.post('/:productId/variants', csrfProtection, validateParams(adminProductIdParamsSchema), validateBody(adminProductVariantCreateSchema), createAdminProductVariantController);
router.delete('/:productId/variants/:variantId', csrfProtection, validateParams(adminProductVariantParamsSchema), deleteAdminProductVariantController);

router.patch(
  '/:productId/variants/:variantId/stock',
  csrfProtection,
  validateParams(adminProductVariantParamsSchema),
  validateBody(adminProductStockSchema),
  adjustAdminProductVariantStockController
);

router.patch(
  '/:productId/variants/:variantId/status',
  csrfProtection,
  validateParams(adminProductVariantParamsSchema),
  validateBody(adminProductStatusSchema),
  updateAdminProductVariantStatusController
);

router.patch(
  '/:productId/status',
  csrfProtection,
  validateParams(adminProductIdParamsSchema),
  validateBody(adminProductStatusSchema),
  updateAdminProductStatusController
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
  '/:productId/try-on-assets',
  validateParams(tryOnProductParamsSchema),
  listAdminProductTryOnAssetsController
);

router.put(
  '/:productId/try-on-assets',
  csrfProtection,
  validateParams(tryOnProductParamsSchema),
  validateBody(replaceProductTryOnAssetsSchema),
  replaceAdminProductTryOnAssetsController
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