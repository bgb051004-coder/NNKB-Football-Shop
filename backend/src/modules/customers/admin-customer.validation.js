import { z } from 'zod';

const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().refine((value) => [10, 15].includes(value), {
    message: 'Limit must be 10 or 15.',
  }).default(10),
};

export const adminCustomerListQuerySchema = z.object({
  ...pagination,
  keyword: z.string().trim().min(1).max(100).optional(),
  status: z.enum(['ACTIVE', 'LOCKED']).optional(),
  sort: z.enum(['newest', 'oldest']).default('newest'),
}).strict();

export const adminCustomerIdParamsSchema = z.object({
  customerId: z.uuid(),
}).strict();

export const adminCustomerOrdersQuerySchema = z.object({
  ...pagination,
  status: z.enum([
    'PENDING_CONFIRMATION',
    'CONFIRMED',
    'REJECTED',
    'CANCELLED',
    'SHIPPING',
    'DELIVERED',
  ]).optional(),
  paymentStatus: z.enum(['UNPAID', 'PAID']).optional(),
}).strict();

export const updateAdminCustomerStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'LOCKED']),
  reason: z.string().trim().min(1).max(500).optional(),
}).strict().refine(
  (value) => value.status !== 'LOCKED' || Boolean(value.reason),
  { message: 'A reason is required when locking a customer.', path: ['reason'] }
);
