import { z } from 'zod';
import { normalizePhone } from '../../utils/phone.js';

export const trackOrderQuerySchema = z.object({
  orderCode: z.string()
    .trim()
    .min(1)
    .max(30)
    .regex(/^[A-Za-z0-9-]+$/, 'Order code contains invalid characters.')
    .transform((value) => value.toUpperCase()),

  phone: z.string()
    .max(30)
    .transform((value, context) => {
      const phone = normalizePhone(value);
      if (phone) return phone;

      context.addIssue({
        code: 'custom',
        message: 'Phone must contain 10 digits and start with 0 or +84.',
      });
      return z.NEVER;
    }),
}).strict();
