import { z } from 'zod';

import { productUnitSchema } from './admin-product.validation.js';

const uuidSchema = z.uuid();

export const adminProductImportRecordSchema = z.object({
  productCode: z.string().max(20).optional(),
  name: z.string().trim().min(1).max(200),
  description: z.string().max(2000).nullable().optional(),
  categoryId: uuidSchema,
  categoryName: z.string().max(100).optional(),
  teamId: uuidSchema,
  teamName: z.string().max(100).optional(),
  seasonId: uuidSchema.nullable().optional(),
  seasonName: z.string().max(100).nullable().optional(),
  shirtType: z.enum(['HOME', 'AWAY', 'THIRD', 'GOALKEEPER', 'TRAINING']),
  price: z.number().int().min(0).max(2_147_483_647),
  unit: productUnitSchema.optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  variants: z.array(z.object({
    size: z.string().trim().min(1).max(10),
    stockQuantity: z.number().int().min(0).max(2_147_483_647).optional(),
    status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  }).strict())
    .min(1)
    .max(20)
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
  shirtType: z.enum(['HOME', 'AWAY', 'THIRD', 'GOALKEEPER', 'TRAINING']).optional(),
  sortBy: z.enum(['name', 'productCode', 'price', 'createdAt', 'updatedAt']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  format: z.enum(['xlsx', 'json', 'xml']).default('xlsx'),
}).strict();
