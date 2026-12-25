import { listActiveSessions, listAdminLoginHistory, revokeSession } from './admin-security.service.js';

export async function listAdminLoginHistoryController(req, res) {
  const result = await listAdminLoginHistory(req.validatedQuery);
  return res.status(200).json({ success: true, data: result, message: 'Admin login history retrieved successfully.' });
}

export async function listActiveSessionsController(req, res) {
  const result = await listActiveSessions(req.validatedQuery, req.sessionID);
  return res.status(200).json({ success: true, data: result, message: 'Active sessions retrieved successfully.' });
}

export async function revokeSessionController(req, res) {
  await revokeSession(req.validatedParams.id, req.account, req.sessionID);
  return res.status(204).end();
}
