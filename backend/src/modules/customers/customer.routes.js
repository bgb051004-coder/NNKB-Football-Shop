import express from 'express';
import { customerNotificationRoutes } from '../notifications/notification.routes.js';
import wishlistRoutes from './wishlist.routes.js';
import { authenticate } from '../../middlewares/authenticate.middleware.js';
import { authorize } from '../../middlewares/authorize.middleware.js';
import { csrfProtection } from '../../middlewares/csrf.middleware.js';
import { validateBody, validateParams } from '../../middlewares/validate.middleware.js';
import {
  createCustomerAddressSchema,
  customerAddressParamsSchema,
  deleteCustomerAccountSchema,
  updateCustomerAddressSchema,
  updateCustomerProfileSchema,
} from './customer.validation.js';
import {
  createCustomerAddressController,
  deleteCustomerAccountController,
  deleteCustomerAddressController,
  getCustomerProfileController,
  listCustomerAddressesController,
  updateCustomerAddressController,
  updateCustomerProfileController,
} from './customer.controller.js';

const router = express.Router();
router.use(authenticate, authorize('CUSTOMER'));
router.use('/me/notifications', customerNotificationRoutes);
router.use('/me/wishlist', wishlistRoutes);

router.get('/me', getCustomerProfileController);
router.patch('/me', csrfProtection, validateBody(updateCustomerProfileSchema), updateCustomerProfileController);
router.delete('/me', csrfProtection, validateBody(deleteCustomerAccountSchema), deleteCustomerAccountController);
router.get('/me/addresses', listCustomerAddressesController);
router.post('/me/addresses', csrfProtection, validateBody(createCustomerAddressSchema), createCustomerAddressController);
router.patch('/me/addresses/:addressId', csrfProtection, validateParams(customerAddressParamsSchema), validateBody(updateCustomerAddressSchema), updateCustomerAddressController);
router.delete('/me/addresses/:addressId', csrfProtection, validateParams(customerAddressParamsSchema), deleteCustomerAddressController);

export default router;
