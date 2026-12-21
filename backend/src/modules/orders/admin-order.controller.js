import { rejectAdminOrder } from './admin-order.service.js';

export async function rejectAdminOrderController(req, res) {
  const order = await rejectAdminOrder(
    req.validatedParams.orderId,
    req.account.id,
    req.validatedBody.reason
  );

  // Prisma returns monetary columns as BigInt; JSON responses expose them as decimal strings.
  return res.status(200).json({
    success: true,
    data: {
      ...order,
      totalAmount: order.totalAmount.toString(),
    },
    message: 'Order rejected and inventory restored successfully.',
  });
}
