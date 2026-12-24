import express from 'express';
import { csrfProtection } from '../../middlewares/csrf.middleware.js';
import { validateBody, validateParams, validateQuery } from '../../middlewares/validate.middleware.js';
import {
  addToWishlistController,
  listWishlistController,
  removeFromWishlistController,
} from './wishlist.controller.js';
import { wishlistProductSchema, wishlistQuerySchema } from './wishlist.validation.js';

// Mounted under the Customer router, which already requires a CUSTOMER session.
const router = express.Router();

router.get('/', validateQuery(wishlistQuerySchema), listWishlistController);
router.post('/', csrfProtection, validateBody(wishlistProductSchema), addToWishlistController);
router.delete('/:productId', csrfProtection, validateParams(wishlistProductSchema), removeFromWishlistController);

export default router;
