import { trackOrder } from './public-order-tracking.service.js';

export async function trackOrderController(req, res) {
  const order = await trackOrder(req.validatedQuery);
  res.set('Cache-Control', 'no-store');
  return res.status(200).json({
    success: true,
    data: { order },
    message: 'Order retrieved successfully.',
  });
}
