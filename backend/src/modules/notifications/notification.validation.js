import { z } from 'zod';

const uuidSchema = z.uuid();

export const notificationParamsSchema = z.object({
  notificationId: uuidSchema,
}).strict();

export const notificationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  type: z.string().trim().min(1).max(50).optional(),
  isRead: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
}).strict();

export const bulkDeleteNotificationsSchema = z.object({
  notificationIds: z.array(uuidSchema).min(1).max(100),
}).strict().refine((value) => new Set(value.notificationIds).size === value.notificationIds.length, {
  message: 'Notification IDs must be unique.',
  path: ['notificationIds'],
});
