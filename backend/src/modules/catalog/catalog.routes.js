import express from 'express';
import { csrfProtection } from '../../middlewares/csrf.middleware.js';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../middlewares/validate.middleware.js';
import {
  catalogIdParamsSchema,
  catalogListQuerySchema,
  createCatalogEntrySchema,
  updateCatalogEntrySchema,
  updateCatalogStatusSchema,
} from './catalog.validation.js';
import {
  categoryController,
  teamController,
} from './catalog.controller.js';
import seasonRoutes from './season.routes.js';

const router = express.Router();

function mountEntityRoutes(path, controller) {
  router.get(`/${path}`, validateQuery(catalogListQuerySchema), controller.list);
  router.post(
    `/${path}`,
    csrfProtection,
    validateBody(createCatalogEntrySchema),
    controller.create
  );
  router.get(
    `/${path}/:catalogId`,
    validateParams(catalogIdParamsSchema),
    controller.get
  );
  router.patch(
    `/${path}/:catalogId`,
    csrfProtection,
    validateParams(catalogIdParamsSchema),
    validateBody(updateCatalogEntrySchema),
    controller.update
  );
  router.patch(
    `/${path}/:catalogId/status`,
    csrfProtection,
    validateParams(catalogIdParamsSchema),
    validateBody(updateCatalogStatusSchema),
    controller.updateStatus
  );
}

mountEntityRoutes('categories', categoryController);
mountEntityRoutes('teams', teamController);
router.use('/seasons', seasonRoutes);

export default router;
