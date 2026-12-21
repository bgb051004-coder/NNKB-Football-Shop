import express from 'express';
import { validateQuery } from '../../middlewares/validate.middleware.js';
import {
  adminInventoryAdjustmentsQuerySchema,
  adminInventoryListQuerySchema,
} from './admin-inventory.validation.js';
import {
  listAdminInventoryAdjustmentsController,
  listAdminInventoryController,
} from './admin-inventory.controller.js';

const router = express.Router();

router.get(
  '/',
  validateQuery(adminInventoryListQuerySchema),
  listAdminInventoryController
);

router.get(
  '/adjustments',
  validateQuery(adminInventoryAdjustmentsQuerySchema),
  listAdminInventoryAdjustmentsController
);

export default router;
