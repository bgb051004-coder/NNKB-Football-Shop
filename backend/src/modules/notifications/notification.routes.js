import express from 'express';
import { csrfProtection } from '../../middlewares/csrf.middleware.js';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../middlewares/validate.middleware.js';
import {
  bulkDeleteNotificationsController,
  deleteNotificationController,
  getNotificationDetailController,
  listNotificationsController,
  markAllNotificationsReadController,
  markNotificationReadController,
} from './notification.controller.js';
import {
  bulkDeleteNotificationsSchema,
  notificationParamsSchema,
  notificationQuerySchema,
} from './notification.validation.js';

function createNotificationRouter() {
  const router = express.Router();

  router.get('/', validateQuery(notificationQuerySchema), listNotificationsController);
  router.get('/:notificationId', validateParams(notificationParamsSchema), getNotificationDetailController);
  router.patch('/:notificationId/read', csrfProtection, validateParams(notificationParamsSchema), markNotificationReadController);
  router.patch('/read-all', csrfProtection, markAllNotificationsReadController);
  router.delete('/:notificationId', csrfProtection, validateParams(notificationParamsSchema), deleteNotificationController);
  router.post('/bulk-delete', csrfProtection, validateBody(bulkDeleteNotificationsSchema), bulkDeleteNotificationsController);

  return router;
}

export const adminNotificationRoutes = createNotificationRouter();
export const customerNotificationRoutes = createNotificationRouter();
