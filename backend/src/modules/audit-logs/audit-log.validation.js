import { z } from 'zod';

const dateSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(value + 'T00:00:00.000Z');
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, 'Date must be a real calendar date.');

export const auditLogParamsSchema = z.object({
  auditLogId: z.uuid(),
}).strict();

export const auditLogQuerySchema = z.object({
  format: z.enum(['xlsx', 'json', 'xml']).default('xlsx'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().refine((value) => value === 10 || value === 15).default(10),
  action: z.string().trim().min(1).max(100).optional(),
  result: z.enum(['SUCCESS', 'FAILURE', 'DENIED']).optional(),
  entityType: z.string().trim().min(1).max(50).optional(),
  keyword: z.string().trim().min(1).max(100).optional(),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
}).strict().refine((query) => Boolean(query.from) === Boolean(query.to), {
  message: 'Both from and to must be provided together.',
  path: ['from'],
}).refine((query) => !query.from || query.from <= query.to, {
  message: 'from must be earlier than or equal to to.',
  path: ['from'],
});
