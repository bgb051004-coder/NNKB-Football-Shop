import express from 'express';
import { orderTrackingRateLimit } from '../../middlewares/order-tracking-rate-limit.middleware.js';
import { validateQuery } from '../../middlewares/validate.middleware.js';
import { trackOrderController } from './public-order-tracking.controller.js';
import { trackOrderQuerySchema } from './public-order-tracking.validation.js';

const router = express.Router();

router.get(
  '/track',
  orderTrackingRateLimit,
  validateQuery(trackOrderQuerySchema),
  trackOrderController
);

export default router;
