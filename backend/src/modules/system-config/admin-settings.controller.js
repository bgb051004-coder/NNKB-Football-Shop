import {
  getAdminSettings,
  updateAdminSettings,
  clearAdminShippingFee,
} from './admin-settings.service.js';

export async function getAdminSettingsController(req, res) {
  const settings = await getAdminSettings();
  return res.status(200).json({
    success: true,
    data: { settings },
    message: 'Admin settings retrieved successfully.',
  });
}

export async function updateAdminSettingsController(req, res) {
  const result = await updateAdminSettings(req.account.id, req.validatedBody);
  return res.status(200).json({
    success: true,
    data: result,
    message: 'Admin settings updated successfully.',
  });
}

export async function clearAdminShippingFeeController(req, res) {
  const result = await clearAdminShippingFee(req.account.id);
  return res.status(200).json({ success: true, data: result, message: 'Shipping fee configuration cleared.' });
}
