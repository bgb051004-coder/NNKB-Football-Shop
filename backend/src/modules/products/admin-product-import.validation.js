import { z } from 'zod';

const uuidSchema = z.uuid();
const shirtTypeSchema = z.enum(['HOME', 'AWAY', 'THIRD']);
const sizeSchema = z.enum(['S', 'M', 'L', 'XL', 'XXL']);

export const adminProductImportRecordSchema = z.object({
  productCode: z.string().max(20).optional(),
  name: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(2000).nullable().optional(),
  categoryId: uuidSchema,
  categoryName: z.string().max(100).optional(),
  teamId: uuidSchema,
  teamName: z.string().max(100).optional(),
  seasonId: uuidSchema,
  seasonName: z.string().max(100).nullable().optional(),
  shirtType: shirtTypeSchema,
  price: z.number().int().min(0).max(2_147_483_647),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  variants: z.array(z.object({
    size: z.string().trim().toUpperCase().pipe(sizeSchema),
    stockQuantity: z.number().int().min(0).max(2_147_483_647).optional(),
    status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  }).strict())
    .min(1)
    .max(5)
    .refine((variants) =>
      new Set(variants.map((variant) => variant.size.toUpperCase())).size === variants.length,
    { message: 'Variant sizes must be unique.' }),
}).strict();

export const adminProductExportQuerySchema = z.object({
  keyword: z.string().trim().min(1).max(100).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  categoryId: uuidSchema.optional(),
  teamId: uuidSchema.optional(),
  seasonId: uuidSchema.optional(),
  shirtType: shirtTypeSchema.optional(),
  sortBy: z.enum(['name', 'productCode', 'price', 'createdAt', 'updatedAt']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  format: z.enum(['xlsx', 'json', 'xml']).default('xlsx'),
}).strict();
