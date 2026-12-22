import { z } from 'zod';

export const updateAdminSettingsSchema = z.object({
  shippingFee: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).optional(),
  lowStockThreshold: z.number().int().min(0).max(2147483647).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, {
  message: 'At least one setting must be provided.',
});
