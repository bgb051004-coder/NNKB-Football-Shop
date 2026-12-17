import express from 'express';
import { authenticate } from '../../middlewares/authenticate.middleware.js';
import { authorize } from '../../middlewares/authorize.middleware.js';
import { csrfProtection } from '../../middlewares/csrf.middleware.js';
import { validateBody } from '../../middlewares/validate.middleware.js';
import catalogRoutes from '../catalog/catalog.routes.js';
import {
  getAdminProfile,
  patchAdminProfile,
} from './admin.controller.js';
import { updateAdminProfileSchema } from './admin.validation.js';

const router = express.Router();

router.use(authenticate, authorize('ADMIN'));
router.get('/profile', getAdminProfile);
router.patch(
  '/profile',
  csrfProtection,
  validateBody(updateAdminProfileSchema),
  patchAdminProfile
);
router.use('/', catalogRoutes);

export default router;
