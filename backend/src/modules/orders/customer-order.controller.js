import {
  cancelCustomerOrder,
  createCustomerOrder,
  getCustomerOrder,
  getCustomerOrderStatusHistory,
  listCustomerOrders,
  reportCustomerBankTransfer,
} from './customer-order.service.js';

export async function createCustomerOrderController(req, res) {
  const result = await createCustomerOrder(req.account.id, req.idempotencyKey, req.validatedBody);
  return res.status(result.replayed ? 200 : 201).json({
    success: true,
    data: { order: result.order },
    message: result.replayed ? 'Previously created order returned.' : 'Order created successfully.',
  });
}

export async function listCustomerOrdersController(req, res) {
  const result = await listCustomerOrders(req.account.id, req.validatedQuery);
  return res.status(200).json({
    success: true,
    data: result,
    message: 'Orders retrieved successfully.',
  });
}

export async function getCustomerOrderController(req, res) {
  const order = await getCustomerOrder(req.account.id, req.validatedParams.orderId);
  return res.status(200).json({
    success: true,
    data: { order },
    message: 'Order retrieved successfully.',
  });
}

export async function getCustomerOrderStatusHistoryController(req, res) {
  const history = await getCustomerOrderStatusHistory(req.account.id, req.validatedParams.orderId);
  return res.status(200).json({
    success: true,
    data: { history },
    message: 'Order status history retrieved successfully.',
  });
}

export async function cancelCustomerOrderController(req, res) {
  const result = await cancelCustomerOrder(
    req.account.id,
    req.validatedParams.orderId,
    req.validatedBody.reason
  );
  return res.status(200).json({
    success: true,
    data: { order: result },
    message: 'Order cancelled and inventory restored successfully.',
  });
}

export async function reportCustomerBankTransferController(req, res) {
  const result = await reportCustomerBankTransfer(req.account.id, req.validatedParams.orderId);
  return res.status(200).json({ success: true, data: result, message: 'Bank transfer report submitted for Admin verification.' });
}
