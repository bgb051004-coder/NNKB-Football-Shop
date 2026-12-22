import { z } from 'zod';

export const updateAdminSettingsSchema = z.object({
  shippingFee: z.number().min(0).max(Number.MAX_SAFE_INTEGER)
    .refine(Number.isInteger, 'Shipping fee must be an integer.')
    .optional(),
  lowStockThreshold: z.number().min(0).max(2147483647)
    .refine(Number.isInteger, 'Low-stock threshold must be an integer.')
    .optional(),
}).strict().refine((value) => Object.keys(value).length > 0, {
  message: 'At least one setting must be provided.',
});
