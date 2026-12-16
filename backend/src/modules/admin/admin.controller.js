import {
  getAdminProfile as fetchAdminProfile,
  updateAdminProfile,
} from './admin.service.js';

export async function getAdminProfile(req, res) {
  const profile = await fetchAdminProfile(req.account.id);

  return res.status(200).json({
    success: true,
    data: { profile },
    message: 'Admin profile retrieved successfully.',
  });
}

export async function patchAdminProfile(req, res) {
  const profile = await updateAdminProfile(
    req.account.id,
    req.validatedBody.fullName
  );

  return res.status(200).json({
    success: true,
    data: { profile },
    message: 'Admin profile updated successfully.',
  });
}
