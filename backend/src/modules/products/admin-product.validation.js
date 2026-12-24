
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

export const adminProductVariantCreateSchema = z.object({ size: z.string().trim().min(1).max(10).transform((value) => value.toUpperCase()) }).strict();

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

export const productUnitSchema = z.string()
  .trim()
  .min(1, 'Unit is required.')
  .max(30, 'Unit must not exceed 30 characters.');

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
  unit: productUnitSchema.optional(),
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


const productVariantCreateSchema = z.object({
  size: z.string().trim().min(1).max(10),
  stockQuantity: z.number()
    .min(0)
    .max(2_147_483_647)
    .refine(Number.isInteger, 'Stock quantity must be an integer.'),
}).strict();

export const adminProductCreateSchema = z.object({
  name: productNameSchema,
  description: productDescriptionSchema,
  categoryId: uuidSchema,
  teamId: uuidSchema,
  seasonId: uuidSchema.nullable().optional(),
  shirtType: z.enum([
    'HOME',
    'AWAY',
    'THIRD',
    'GOALKEEPER',
    'TRAINING',
  ]),
  price: z.number()
    .min(0)
    .max(2_147_483_647)
    .refine(Number.isInteger, 'Price must be an integer.'),
  unit: productUnitSchema.optional(),
  variants: z.array(productVariantCreateSchema)
    .min(1, 'At least one size variant is required.')
    .max(20, 'At most 20 size variants are allowed.')
    .refine((variants) =>
      new Set(variants.map((variant) => variant.size.toUpperCase())).size === variants.length,
    { message: 'Variant sizes must be unique.' }),
}).strict();

export const adminProductCreateImageMetadataSchema = z.array(
  z.object({
    clientId: z.string().trim().min(1).max(100),
    displayOrder: z.number().int().min(0).max(1000).optional(),
    isPrimary: z.boolean().optional(),
  }).strict()
).max(10);


export const adminProductBulkCopySchema = z.object({
  productIds: z.array(uuidSchema)
    .min(1, 'At least one Product ID must be provided.')
    .max(100, 'At most 100 Products can be copied per request.')
    .refine((ids) => new Set(ids).size === ids.length, {
      message: 'Product IDs must not contain duplicates.',
    }),
}).strict();
