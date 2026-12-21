import { rejectAdminOrder } from './admin-order.service.js';

export async function rejectAdminOrderController(req, res) {
  const order = await rejectAdminOrder(
    req.validatedParams.orderId,
    req.account.id,
    req.validatedBody.reason
  );

  return res.status(200).json({
    success: true,
    data: order,
    message: 'Order rejected and inventory restored successfully.',
  });
}
