import express from 'express';
import { csrfProtection } from '../../middlewares/csrf.middleware.js';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../middlewares/validate.middleware.js';
import {
  catalogListQuerySchema,
  updateCatalogStatusSchema,
} from './catalog.validation.js';
import {
  createSeasonSchema,
  seasonIdParamsSchema,
  updateSeasonSchema,
} from './season.validation.js';
import {
  createSeasonController,
  getSeasonController,
  listSeasonsController,
  updateSeasonController,
  updateSeasonStatusController,
} from './season.controller.js';

const router = express.Router();

router.get('/', validateQuery(catalogListQuerySchema), listSeasonsController);
router.post(
  '/',
  csrfProtection,
  validateBody(createSeasonSchema),
  createSeasonController
);
router.get(
  '/:seasonId',
  validateParams(seasonIdParamsSchema),
  getSeasonController
);
router.patch(
  '/:seasonId',
  csrfProtection,
  validateParams(seasonIdParamsSchema),
  validateBody(updateSeasonSchema),
  updateSeasonController
);
router.patch(
  '/:seasonId/status',
  csrfProtection,
  validateParams(seasonIdParamsSchema),
  validateBody(updateCatalogStatusSchema),
  updateSeasonStatusController
);

export default router;
