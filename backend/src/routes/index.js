
import express from 'express';

import aiRoutes from '../modules/ai/ai.routes.js';
import { getAIHealth } from '../modules/ai/ai.controller.js';
import authRoutes from '../modules/auth/auth.routes.js';
import adminRoutes from '../modules/admin/admin.routes.js';
import publicCatalogRoutes from '../modules/catalog/public-catalog.routes.js';
import publicProductRoutes from '../modules/products/public-product.routes.js';
import publicOrderTrackingRoutes from '../modules/orders/public-order-tracking.routes.js';
import customerOrderRoutes from '../modules/orders/customer-order.routes.js';
import publicCheckoutRoutes from '../modules/checkout/public-checkout.routes.js';
import customerCartRoutes from '../modules/cart/cart.routes.js';
import notificationStreamRoutes from '../modules/notifications/notification-stream.routes.js';
import customerRoutes from '../modules/customers/customer.routes.js';
import publicAnnouncementRoutes from '../modules/system-config/public-announcement.routes.js';
import { publicRouter as publicCouponRoutes, customerRouter as customerCouponRoutes } from '../modules/coupons/coupon.routes.js';

const router = express.Router();

router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'NNKB Backend is running!',
    service: 'backend',
  });
});

// Keep the existing AI health endpoint.
router.get('/ai/health', getAIHealth);

// Versioned AI API.
router.use('/v1/ai', aiRoutes);
router.use('/v1', publicCatalogRoutes);
router.use('/v1/announcement', publicAnnouncementRoutes);
router.use('/v1/coupons', publicCouponRoutes);
router.use('/v1/coupons', customerCouponRoutes);
router.use('/v1/auth', authRoutes);
router.use('/v1/admin', adminRoutes);
router.use('/v1/products', publicProductRoutes);
router.use('/v1/checkout', publicCheckoutRoutes);
// Public tracking must be mounted before the Customer-only order routes.
router.use('/v1/orders', publicOrderTrackingRoutes);
router.use('/v1/orders', customerOrderRoutes);
router.use('/v1/cart', customerCartRoutes);
router.use('/v1/customers', customerRoutes);
router.use('/v1/notifications', notificationStreamRoutes);

export default router;
