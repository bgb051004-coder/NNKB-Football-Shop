import express from 'express';
import { authenticate } from '../../middlewares/authenticate.middleware.js';
import { authorize } from '../../middlewares/authorize.middleware.js';
import { csrfProtection } from '../../middlewares/csrf.middleware.js';
import { validateBody, validateParams, validateQuery } from '../../middlewares/validate.middleware.js';
import {
  adminCouponListQuerySchema, couponIdParamsSchema, couponListQuerySchema,
  createCouponSchema, updateCouponSchema, updateCouponStatusSchema,
  validateCouponSchema,
} from './coupon.validation.js';
import {
  createAdminCouponController, getAdminCouponController, listAdminCouponsController,
  listPublicCouponsController, updateAdminCouponController,
  updateAdminCouponStatusController, validateCustomerCouponController,
} from './coupon.controller.js';

const publicRouter = express.Router();
publicRouter.get('/', validateQuery(couponListQuerySchema), listPublicCouponsController);

const customerRouter = express.Router();
customerRouter.use(authenticate, authorize('CUSTOMER'));
customerRouter.post('/validate', csrfProtection, validateBody(validateCouponSchema), validateCustomerCouponController);

const adminRouter = express.Router();
adminRouter.use(authenticate, authorize('ADMIN'));
adminRouter.get('/', validateQuery(adminCouponListQuerySchema), listAdminCouponsController);
adminRouter.post('/', csrfProtection, validateBody(createCouponSchema), createAdminCouponController);
adminRouter.get('/:couponId', validateParams(couponIdParamsSchema), getAdminCouponController);
adminRouter.patch('/:couponId/status', csrfProtection, validateParams(couponIdParamsSchema), validateBody(updateCouponStatusSchema), updateAdminCouponStatusController);
adminRouter.patch('/:couponId', csrfProtection, validateParams(couponIdParamsSchema), validateBody(updateCouponSchema), updateAdminCouponController);

export { publicRouter, customerRouter, adminRouter };
