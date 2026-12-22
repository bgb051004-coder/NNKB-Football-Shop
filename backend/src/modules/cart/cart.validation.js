import { z } from 'zod';

const uuidSchema = z.uuid();

export const cartItemParamsSchema = z.object({
  cartItemId: uuidSchema,
}).strict();

export const addCartItemSchema = z.object({
  variantId: uuidSchema,
  quantity: z.number().int().min(1).max(99),
}).strict();

export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(1).max(99),
}).strict();

export const syncCartSchema = z.object({
  items: z.array(z.object({
    variantId: uuidSchema,
    quantity: z.number().int().min(1).max(99),
  }).strict()).max(100),
}).strict();

export const cartIdempotencyKeySchema = z.string().trim().min(8).max(100)
  .regex(/^[A-Za-z0-9._:-]+$/);
