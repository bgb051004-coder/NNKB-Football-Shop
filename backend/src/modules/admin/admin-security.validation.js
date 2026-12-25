import { z } from 'zod';

const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
};

export const loginHistoryQuerySchema = z.object({
  ...pagination,
  result: z.enum(['SUCCESS', 'FAILURE']).optional(),
}).strict();

export const sessionListQuerySchema = z.object({
  ...pagination,
  role: z.enum(['ADMIN', 'CUSTOMER']).optional(),
}).strict();

// The last 8 characters of a session ID, as returned by the session list.
export const sessionIdParamsSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]{8}$/),
}).strict();
