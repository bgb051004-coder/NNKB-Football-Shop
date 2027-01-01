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
import adminOrderRoutes from '../orders/admin-order.routes.js';
import adminCustomerRoutes from '../customers/admin-customer.routes.js';
import { getAdminDashboardController } from './admin-dashboard.controller.js';
import { adminRouter as adminCouponRoutes } from '../coupons/coupon.routes.js';
import { adminDashboardQuerySchema } from './admin-dashboard.validation.js';
import { validateQuery } from '../../middlewares/validate.middleware.js';
import { adminNotificationRoutes } from '../notifications/notification.routes.js';
import auditLogRoutes from '../audit-logs/audit-log.routes.js';
import adminSettingsRoutes from '../system-config/admin-settings.routes.js';
import adminTryOnAssetRoutes from '../try-on-assets/admin-try-on-asset.routes.js';

const router = express.Router();

router.use(authenticate, authorize('ADMIN'));
router.get('/profile', getAdminProfile);
router.get('/dashboard', validateQuery(adminDashboardQuerySchema), getAdminDashboardController);
router.patch(
  '/profile',
  csrfProtection,
  validateBody(updateAdminProfileSchema),
  patchAdminProfile
);
router.use('/', catalogRoutes);
router.use('/products', adminProductRoutes);
router.use('/inventory', adminInventoryRoutes);
router.use('/orders', adminOrderRoutes);
router.use('/customers', adminCustomerRoutes);
router.use('/coupons', adminCouponRoutes);
router.use('/notifications', adminNotificationRoutes);
router.use('/audit-logs', auditLogRoutes);
router.use('/settings', adminSettingsRoutes);
router.use('/try-on-assets', adminTryOnAssetRoutes);

export default router;
