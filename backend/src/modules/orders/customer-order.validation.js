import { z } from 'zod';

const uuidSchema = z.uuid();
const moneySchema = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
const checkoutItemSchema = z.object({
  variantId: uuidSchema,
  quantity: z.number().int().min(1).max(99),
  expectedUnitPrice: moneySchema,
  cartItemId: uuidSchema.optional(),
  cartItemUpdatedAt: z.iso.datetime({ offset: true }).optional(),
}).strict().refine(
  (item) => Boolean(item.cartItemId) === Boolean(item.cartItemUpdatedAt),
  { message: 'cartItemId and cartItemUpdatedAt must be provided together.' }
);

export const createCustomerOrderSchema = z.object({
  addressId: uuidSchema,
  items: z.array(checkoutItemSchema).min(1).max(50),
  coupon: z.object({ code: z.string().trim().min(1).max(50) }).strict().nullable().optional(),
  expectedShippingFee: moneySchema,
}).strict().refine(
  (body) => new Set(body.items.map((item) => item.variantId)).size === body.items.length,
  { message: 'Each variant may appear only once.', path: ['items'] }
);

export const customerOrderIdParamsSchema = z.object({ orderId: uuidSchema }).strict();
export const idempotencyKeySchema = z.string().trim().min(8).max(100).regex(/^[A-Za-z0-9._:-]+$/);
