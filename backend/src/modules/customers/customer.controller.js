import {
  createCustomerAddress,
  deleteCustomerAccount,
  deleteCustomerAddress,
  getCustomerProfile,
  listCustomerAddresses,
  updateCustomerAddress,
  updateCustomerProfile,
} from './customer.service.js';

export async function getCustomerProfileController(req, res) {
  const profile = await getCustomerProfile(req.account.id);
  return res.status(200).json({ success: true, data: { customer: profile }, message: 'Customer profile retrieved successfully.' });
}

export async function updateCustomerProfileController(req, res) {
  const profile = await updateCustomerProfile(req.account.id, req.validatedBody);
  return res.status(200).json({ success: true, data: { customer: profile }, message: 'Customer profile updated successfully.' });
}

export async function listCustomerAddressesController(req, res) {
  const addresses = await listCustomerAddresses(req.account.id);
  return res.status(200).json({ success: true, data: { addresses }, message: 'Customer addresses retrieved successfully.' });
}

export async function createCustomerAddressController(req, res) {
  const address = await createCustomerAddress(req.account.id, req.validatedBody);
  return res.status(201).json({ success: true, data: { address }, message: 'Address created successfully.' });
}

export async function updateCustomerAddressController(req, res) {
  const address = await updateCustomerAddress(req.account.id, req.validatedParams.addressId, req.validatedBody);
  return res.status(200).json({ success: true, data: { address }, message: 'Address updated successfully.' });
}

export async function deleteCustomerAddressController(req, res) {
  await deleteCustomerAddress(req.account.id, req.validatedParams.addressId);
  return res.status(204).end();
}

export async function deleteCustomerAccountController(req, res) {
  await deleteCustomerAccount(req.account.id, req.validatedBody.currentPassword);
  res.clearCookie('nnkb.sid', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });
  return res.status(204).end();
}
