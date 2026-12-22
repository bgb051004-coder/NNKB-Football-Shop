import express from 'express';
import { authenticate } from '../../middlewares/authenticate.middleware.js';
import { authorize } from '../../middlewares/authorize.middleware.js';
import { csrfProtection } from '../../middlewares/csrf.middleware.js';
import { validateBody, validateParams } from '../../middlewares/validate.middleware.js';
import { AppError } from '../../utils/app-error.js';
import {
  addCartItemSchema,
  cartIdempotencyKeySchema,
  cartItemParamsSchema,
  syncCartSchema,
  updateCartItemSchema,
} from './cart.validation.js';
import {
  addCartItemController,
  clearCartController,
  deleteCartItemController,
  getCartController,
  syncCartController,
  updateCartItemController,
} from './cart.controller.js';

const router = express.Router();
router.use(authenticate, authorize('CUSTOMER'));

router.post('/sync', csrfProtection, (req, res, next) => {
  const parsed = cartIdempotencyKeySchema.safeParse(req.get('Idempotency-Key'));
  if (!parsed.success) {
    return next(new AppError(422, 'IDEMPOTENCY_KEY_INVALID', 'A valid Idempotency-Key header is required.'));
  }
  req.idempotencyKey = parsed.data;
  return next();
}, validateBody(syncCartSchema), syncCartController);

router.get('/', getCartController);
router.post('/items', csrfProtection, validateBody(addCartItemSchema), addCartItemController);
router.patch('/items/:cartItemId', csrfProtection, validateParams(cartItemParamsSchema), validateBody(updateCartItemSchema), updateCartItemController);
router.delete('/items/:cartItemId', csrfProtection, validateParams(cartItemParamsSchema), deleteCartItemController);
router.delete('/', csrfProtection, clearCartController);

export default router;
