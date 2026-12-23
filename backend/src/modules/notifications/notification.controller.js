import {
  bulkDeleteNotifications,
  deleteNotification,
  getNotificationDetail,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from './notification.service.js';

function actorRole(req) {
  return req.account.role;
}

export async function listNotificationsController(req, res) {
  const result = await listNotifications(req.account.id, actorRole(req), req.validatedQuery);
  return res.status(200).json({
    success: true,
    data: result,
    message: 'Notifications retrieved successfully.',
  });
}

export async function getNotificationDetailController(req, res) {
  const notification = await getNotificationDetail(
    req.account.id,
    actorRole(req),
    req.validatedParams.notificationId,
  );
  return res.status(200).json({
    success: true,
    data: { notification },
    message: 'Notification retrieved successfully.',
  });
}

export async function markNotificationReadController(req, res) {
  const result = await markNotificationRead(
    req.account.id,
    actorRole(req),
    req.validatedParams.notificationId,
  );
  return res.status(200).json({
    success: true,
    data: { notification: result },
    message: 'Notification marked as read.',
  });
}

export async function markAllNotificationsReadController(req, res) {
  const result = await markAllNotificationsRead(req.account.id, actorRole(req));
  return res.status(200).json({
    success: true,
    data: result,
    message: 'Notifications marked as read.',
  });
}

export async function deleteNotificationController(req, res) {
  await deleteNotification(req.account.id, actorRole(req), req.validatedParams.notificationId);
  return res.status(204).end();
}

export async function bulkDeleteNotificationsController(req, res) {
  const result = await bulkDeleteNotifications(
    req.account.id,
    actorRole(req),
    req.validatedBody.notificationIds,
  );
  return res.status(200).json({
    success: true,
    data: result,
    message: 'Notification bulk deletion completed.',
  });
}
