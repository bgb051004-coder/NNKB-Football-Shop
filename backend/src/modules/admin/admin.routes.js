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
import adminProductRoutes from '../products/admin-product.routes.js';
import adminInventoryRoutes from '../inventory/admin-inventory.routes.js';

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
router.use('/products', adminProductRoutes);
router.use('/inventory', adminInventoryRoutes);

export default router;
