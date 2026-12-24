import { addToWishlist, listWishlist, removeFromWishlist } from './wishlist.service.js';

export async function listWishlistController(req, res) {
  const result = await listWishlist(req.account.id, req.validatedQuery);
  return res.status(200).json({ success: true, data: result, message: 'Wishlist retrieved successfully.' });
}

export async function addToWishlistController(req, res) {
  const { productId } = req.validatedBody;
  const { created } = await addToWishlist(req.account.id, productId);
  return res.status(created ? 201 : 200).json({
    success: true,
    data: { productId },
    message: created ? 'Product added to wishlist.' : 'Product is already in the wishlist.',
  });
}

export async function removeFromWishlistController(req, res) {
  await removeFromWishlist(req.account.id, req.validatedParams.productId);
  return res.status(204).end();
}
