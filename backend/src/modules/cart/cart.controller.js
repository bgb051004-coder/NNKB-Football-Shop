import {
  addCustomerCartItem,
  clearCustomerCart,
  deleteCustomerCartItem,
  getCustomerCart,
  syncCustomerCart,
  updateCustomerCartItem,
} from './cart.service.js';

export async function getCartController(req, res) {
  const cart = await getCustomerCart(req.account.id);
  return res.status(200).json({ success: true, data: cart, message: 'Cart retrieved successfully.' });
}

export async function addCartItemController(req, res) {
  const cart = await addCustomerCartItem(req.account.id, req.validatedBody.variantId, req.validatedBody.quantity);
  return res.status(200).json({ success: true, data: cart, message: 'Cart item added successfully.' });
}

export async function updateCartItemController(req, res) {
  const cart = await updateCustomerCartItem(req.account.id, req.validatedParams.cartItemId, req.validatedBody.quantity);
  return res.status(200).json({ success: true, data: cart, message: 'Cart item updated successfully.' });
}

export async function deleteCartItemController(req, res) {
  await deleteCustomerCartItem(req.account.id, req.validatedParams.cartItemId);
  return res.status(204).end();
}

export async function clearCartController(req, res) {
  await clearCustomerCart(req.account.id);
  return res.status(204).end();
}

export async function syncCartController(req, res) {
  const cart = await syncCustomerCart(req.account.id, req.idempotencyKey, req.validatedBody);
  return res.status(200).json({ success: true, data: cart, message: 'Guest cart synchronized successfully.' });
}
