import { z } from 'zod';

const uuidSchema = z.uuid();
const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().refine((value) => [10, 15].includes(value), {
    message: 'Limit must be 10 or 15.',
  }).default(10),
};

const statusSchema = z.enum(['ACTIVE', 'INACTIVE']);
const booleanQuerySchema = z.preprocess(
  (value) => value === undefined ? 'false' : value,
  z.enum(['true', 'false']).transform((value) => value === 'true')
);

export const adminInventoryListQuerySchema = z.object({
  ...pagination,
  keyword: z.string().trim().min(1).max(100).optional(),
  productId: uuidSchema.optional(),
  size: z.string().trim().min(1).max(10).optional(),
  productStatus: statusSchema.optional(),
  variantStatus: statusSchema.optional(),
  lowStock: booleanQuerySchema,
  outOfStock: booleanQuerySchema,
}).strict();

export const adminInventoryAdjustmentsQuerySchema = z.object({
  ...pagination,
  productId: uuidSchema.optional(),
  variantId: uuidSchema.optional(),
  sourceType: z.enum([
    'MANUAL',
    'ORDER_CREATED',
    'ORDER_CANCELLED',
    'ORDER_REJECTED',
    'DELIVERY_FAILURE_CANCELLED',
  ]).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
}).strict().refine(
  (query) => !query.from || !query.to || query.from <= query.to,
  { message: '"from" must be earlier than or equal to "to".', path: ['from'] }
);
