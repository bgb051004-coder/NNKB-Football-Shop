import { createCustomerOrder } from './customer-order.service.js';

export async function createCustomerOrderController(req, res) {
  const key = req.get('Idempotency-Key');
  const order = await createCustomerOrder(req.account.id, key, req.validatedBody);
  return res.status(order.replayed ? 200 : 201).json({
    success: true,
    data: { order: order.order },
    message: order.replayed ? 'Previously created order returned.' : 'Order created successfully.',
  });
}
