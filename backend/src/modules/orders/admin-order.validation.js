import { z } from 'zod';

export const adminOrderIdParamsSchema = z.object({
  orderId: z.uuid(),
}).strict();

export const rejectAdminOrderSchema = z.object({
  reason: z.string().trim().min(1).max(1000),
}).strict();

export const adminDeliveryFailureSchema = z.object({
  reason: z.string().trim().min(1).max(1000),
}).strict();

export const adminCancelOrderSchema = z.object({
  reason: z.string().trim().min(1).max(1000),
}).strict();
