
import { z } from 'zod';

const uuidSchema = z.uuid();

export const adminProductListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number()
    .int()
    .refine((value) => [10, 15].includes(value), {
      message: 'Limit must be 10 or 15.',
    })
    .default(10),

  keyword: z.string().trim().min(1).max(100).optional(),

  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),

  categoryId: uuidSchema.optional(),
  teamId: uuidSchema.optional(),
  seasonId: uuidSchema.optional(),

  shirtType: z.enum([
    'HOME',
    'AWAY',
    'THIRD',
    'GOALKEEPER',
    'TRAINING',
  ]).optional(),

  sortBy: z.enum([
    'name',
    'productCode',
    'price',
    'createdAt',
    'updatedAt',
  ]).default('createdAt'),

  sortOrder: z.enum(['asc', 'desc']).default('desc'),
}).strict();

export const adminProductIdParamsSchema = z.object({
  productId: uuidSchema,
}).strict();

export const adminProductVariantParamsSchema = z.object({
  productId: uuidSchema,
  variantId: uuidSchema,
}).strict();

export const adminProductStockSchema = z.object({
  stockQuantity: z.number()
    .int('Stock quantity must be an integer.')
    .min(0, 'Stock quantity must not be negative.')
    .max(2_147_483_647, 'Stock quantity exceeds the maximum allowed value.'),
}).strict();

export const adminProductStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE']),
}).strict();
const productNameSchema = z.string()
  .trim()
  .min(1, 'Product name is required.')
  .max(200, 'Product name must not exceed 200 characters.');

const productDescriptionSchema = z.string()
  .max(2000, 'Description must not exceed 2000 characters.')
  .nullable()
  .optional();

const productPriceSchema = z.number()
  .int('Price must be an integer.')
  .min(0, 'Price must not be negative.')
  .max(2_147_483_647, 'Price exceeds the maximum allowed value.');

export const adminProductMetadataSchema = z.object({
  name: productNameSchema.optional(),
  description: productDescriptionSchema,

  categoryId: uuidSchema.optional(),
  teamId: uuidSchema.optional(),
  seasonId: uuidSchema.nullable().optional(),

  shirtType: z.enum([
    'HOME',
    'AWAY',
    'THIRD',
    'GOALKEEPER',
    'TRAINING',
  ]).optional(),

  price: productPriceSchema.optional(),
}).strict();

export const updateAdminProductSchema = adminProductMetadataSchema.refine(
  (value) => Object.keys(value).length > 0,
  { message: 'At least one field must be provided.' }
);

export const adminProductBulkDeleteSchema = z.object({
  productIds: z.array(uuidSchema)
    .min(1, 'At least one Product ID must be provided.')
    .max(100, 'At most 100 Products can be deleted per request.')
    .refine((ids) => new Set(ids).size === ids.length, {
      message: 'Product IDs must not contain duplicates.',
    }),
}).strict();
