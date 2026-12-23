import express from 'express';
import { csrfProtection } from '../../middlewares/csrf.middleware.js';
import { validateBody } from '../../middlewares/validate.middleware.js';
import {
  getAdminSettingsController,
  updateAdminSettingsController,
  clearAdminShippingFeeController,
} from './admin-settings.controller.js';
import { updateAdminSettingsSchema } from './admin-settings.validation.js';

const router = express.Router();

router.get('/', getAdminSettingsController);
router.patch('/', csrfProtection, validateBody(updateAdminSettingsSchema), updateAdminSettingsController);
router.delete('/shipping-fee', csrfProtection, clearAdminShippingFeeController);

export default router;
