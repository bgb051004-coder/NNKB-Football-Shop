import { z } from 'zod';

const dateSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD.')
  .refine((value) => {
    const date = new Date(value + 'T00:00:00.000Z');
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, 'Date must be a real calendar date.');

export const adminDashboardQuerySchema = z.object({
  period: z.enum(['day', 'month']).default('day'),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
}).strict().refine(
  (query) => Boolean(query.from) === Boolean(query.to),
  { message: 'Both from and to must be provided together.', path: ['from'] }
).refine(
  (query) => !query.from || query.from <= query.to,
  { message: 'from must be earlier than or equal to to.', path: ['from'] }
).refine((query) => {
  if (!query.from) return true;
  const from = new Date(query.from + 'T00:00:00.000Z');
  const to = new Date(query.to + 'T00:00:00.000Z');
  const days = Math.floor((to - from) / 86400000) + 1;
  return query.period === 'day' ? days <= 90 : days <= 366 * 2;
}, {
  message: 'Date range is too large for the selected period.',
  path: ['to'],
});
