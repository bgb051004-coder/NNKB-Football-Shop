import {
  getAdminOrder,
  listAdminOrders,
  cancelAdminOrder,
  confirmAdminCODPayment,
  confirmAdminBankTransferPayment,
  confirmAdminOrder,
  deliverAdminOrder,
  recordAdminDeliveryFailure,
  rejectAdminOrder,
  shipAdminOrder,
} from './admin-order.service.js';

function orderResponse(order) {
  return { ...order, totalAmount: order.totalAmount.toString() };
}

function sendOrder(res, order, message) {
  return res.status(200).json({ success: true, data: orderResponse(order), message });
}

export async function rejectAdminOrderController(req, res) {
  const order = await rejectAdminOrder(req.validatedParams.orderId, req.account.id, req.validatedBody.reason);
  return sendOrder(res, order, 'Order rejected and inventory restored successfully.');
}

export async function confirmAdminOrderController(req, res) {
  const order = await confirmAdminOrder(req.validatedParams.orderId, req.account.id);
  return sendOrder(res, order, 'Order confirmed successfully.');
}

export async function shipAdminOrderController(req, res) {
  const order = await shipAdminOrder(req.validatedParams.orderId, req.account.id);
  return sendOrder(res, order, 'Order marked as shipping successfully.');
}

export async function deliverAdminOrderController(req, res) {
  const order = await deliverAdminOrder(req.validatedParams.orderId, req.account.id);
  return sendOrder(res, order, 'Order marked as delivered successfully.');
}

export async function recordAdminDeliveryFailureController(req, res) {
  const result = await recordAdminDeliveryFailure(req.validatedParams.orderId, req.account.id, req.validatedBody.reason);
  return res.status(201).json({ success: true, data: result, message: 'Delivery failure recorded successfully.' });
}

export async function cancelAdminOrderController(req, res) {
  const order = await cancelAdminOrder(req.validatedParams.orderId, req.account.id, req.validatedBody.reason);
  return sendOrder(res, order, 'Order cancelled and inventory restored successfully.');
}

export async function confirmAdminCODPaymentController(req, res) {
  const payment = await confirmAdminCODPayment(req.validatedParams.orderId, req.account.id);
  return res.status(200).json({ success: true, data: payment, message: 'COD payment confirmed successfully.' });
}


export async function listAdminOrdersController(req, res) {
  const result = await listAdminOrders(req.validatedQuery);
  return res.status(200).json({
    success: true,
    data: result,
    message: 'Orders retrieved successfully.',
  });
}

export async function getAdminOrderController(req, res) {
  const order = await getAdminOrder(req.validatedParams.orderId);
  return res.status(200).json({
    success: true,
    data: { order },
    message: 'Order retrieved successfully.',
  });
}

export async function confirmAdminBankTransferPaymentController(req, res) {
  const payment = await confirmAdminBankTransferPayment(req.validatedParams.orderId, req.account.id, req.validatedBody);
  return res.status(200).json({ success: true, data: payment, message: 'Bank transfer payment confirmed successfully.' });
}
