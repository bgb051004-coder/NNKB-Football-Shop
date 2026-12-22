import { getAdminDashboard } from './admin-dashboard.service.js';

export async function getAdminDashboardController(req, res) {
  const dashboard = await getAdminDashboard(req.validatedQuery);
  return res.status(200).json({
    success: true,
    data: { dashboard },
    message: 'Admin dashboard retrieved successfully.',
  });
}
