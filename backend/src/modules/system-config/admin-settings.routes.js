import express from 'express';
import { csrfProtection } from '../../middlewares/csrf.middleware.js';
import { validateBody } from '../../middlewares/validate.middleware.js';
import {
  getAdminSettingsController,
  updateAdminSettingsController,
  clearAdminShippingFeeController,
} from './admin-settings.controller.js';
import { getAdminAnnouncementController, updateAnnouncementController } from './announcement.controller.js';
import { updateAnnouncementSchema } from './announcement.validation.js';
import { updateAdminSettingsSchema } from './admin-settings.validation.js';

const router = express.Router();

router.get('/', getAdminSettingsController);
router.patch('/', csrfProtection, validateBody(updateAdminSettingsSchema), updateAdminSettingsController);
router.delete('/shipping-fee', csrfProtection, clearAdminShippingFeeController);
router.get('/announcement', getAdminAnnouncementController);
router.put('/announcement', csrfProtection, validateBody(updateAnnouncementSchema), updateAnnouncementController);

export default router;
