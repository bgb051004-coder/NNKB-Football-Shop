import {
  getAdminCustomer,
  listAdminCustomerOrders,
  listAdminCustomers,
  updateAdminCustomerStatus,
} from './admin-customer.service.js';

export async function listAdminCustomersController(req, res) {
  const result = await listAdminCustomers(req.validatedQuery);
  return res.status(200).json({
    success: true,
    data: result,
    message: 'Customers retrieved successfully.',
  });
}

export async function getAdminCustomerController(req, res) {
  const customer = await getAdminCustomer(req.validatedParams.customerId);
  return res.status(200).json({
    success: true,
    data: { customer },
    message: 'Customer retrieved successfully.',
  });
}

export async function listAdminCustomerOrdersController(req, res) {
  const result = await listAdminCustomerOrders(
    req.validatedParams.customerId,
    req.validatedQuery
  );
  return res.status(200).json({
    success: true,
    data: result,
    message: 'Customer orders retrieved successfully.',
  });
}

export async function updateAdminCustomerStatusController(req, res) {
  const result = await updateAdminCustomerStatus(
    req.validatedParams.customerId,
    req.account.id,
    req.validatedBody
  );
  return res.status(200).json({
    success: true,
    data: { customer: result },
    message: result.changed
      ? 'Customer status updated successfully.'
      : 'Customer already has the requested status.',
  });
}
