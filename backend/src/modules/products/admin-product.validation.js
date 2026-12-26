
import { z } from 'zod';

const uuidSchema = z.uuid();
const shirtTypeSchema = z.enum(['HOME', 'AWAY', 'THIRD']);
const sizeSchema = z.enum(['S', 'M', 'L', 'XL', 'XXL']);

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

  shirtType: shirtTypeSchema.optional(),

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

export const adminProductVariantCreateSchema = z.object({ size: z.string().trim().toUpperCase().pipe(sizeSchema) }).strict();

export const adminProductStockSchema = z.object({
  stockQuantity: z.number()
    .int('Stock quantity must be an integer.')
    .min(0, 'Stock quantity must not be negative.')
    .max(2_147_483_647, 'Stock quantity exceeds the maximum allowed value.'),
}).strict();

export const adminProductStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE']),
}).strict();
const productDescriptionSchema = z.string()
  .max(2000, 'Description must not exceed 2000 characters.')
  .nullable()
  .optional();

const productPriceSchema = z.number()
  .int('Price must be an integer.')
  .min(0, 'Price must not be negative.')
  .max(2_147_483_647, 'Price exceeds the maximum allowed value.');

export const adminProductMetadataSchema = z.object({
  description: productDescriptionSchema,

  categoryId: uuidSchema.optional(),
  teamId: uuidSchema.optional(),
  seasonId: uuidSchema.optional(),

  shirtType: shirtTypeSchema.optional(),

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


const productVariantCreateSchema = z.object({
  size: z.string().trim().toUpperCase().pipe(sizeSchema),
  stockQuantity: z.number()
    .min(0)
    .max(2_147_483_647)
    .refine(Number.isInteger, 'Stock quantity must be an integer.'),
}).strict();

export const adminProductCreateSchema = z.object({
  description: productDescriptionSchema,
  categoryId: uuidSchema,
  teamId: uuidSchema,
  seasonId: uuidSchema.optional(),
  shirtType: shirtTypeSchema,
  price: z.number()
    .min(0)
    .max(2_147_483_647)
    .refine(Number.isInteger, 'Price must be an integer.'),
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
