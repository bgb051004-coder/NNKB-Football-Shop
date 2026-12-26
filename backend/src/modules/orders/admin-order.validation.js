import { z } from 'zod';

export const adminOrderIdParamsSchema = z.object({
  orderId: z.uuid(),
}).strict();

export const rejectAdminOrderSchema = z.object({
  reason: z.string().trim().min(1).max(1000),
}).strict();

export const confirmAdminBankTransferSchema = z.object({
  confirmedAmount: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  transferReference: z.string().trim().max(100).optional(),
}).strict();

export const adminDeliveryFailureSchema = z.object({
  reason: z.string().trim().min(1).max(1000),
}).strict();

export const adminCancelOrderSchema = z.object({
  reason: z.string().trim().min(1).max(1000),
}).strict();


export const listAdminOrdersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  keyword: z.string().trim().min(1).max(100).optional(),
  status: z.enum(['PENDING_CONFIRMATION', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'SHIPPING', 'DELIVERED']).optional(),
  paymentStatus: z.enum(['UNPAID', 'PAID']).optional(),
  dateFrom: z.iso.datetime({ offset: true }).optional(),
  dateTo: z.iso.datetime({ offset: true }).optional(),
  sortBy: z.enum(['createdAt', 'totalAmount', 'orderCode']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
}).strict().refine(
  (query) => !query.dateFrom || !query.dateTo || new Date(query.dateFrom) <= new Date(query.dateTo),
  { message: 'dateFrom must not be later than dateTo.', path: ['dateFrom'] }
);
