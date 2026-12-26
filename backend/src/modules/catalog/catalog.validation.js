import { z } from 'zod';

const nameSchema = z.string()
  .trim()
  .min(1, 'Name is required.')
  .max(100, 'Name must not exceed 100 characters.');

const descriptionSchema = z.string()
  .max(2000, 'Description must not exceed 2000 characters.')
  .nullable()
  .optional();

export const createCatalogEntrySchema = z.object({
  name: nameSchema,
  description: descriptionSchema,
  teamType: z.enum(['CLUB', 'NATIONAL']).default('CLUB'),
}).strict();

export const updateCatalogEntrySchema = z.object({
  name: nameSchema.optional(),
  description: descriptionSchema,
  teamType: z.enum(['CLUB', 'NATIONAL']).optional(),
}).strict().refine(
  (value) => value.name !== undefined
    || value.description !== undefined
    || value.teamType !== undefined,
  { message: 'At least one field must be provided.' }
);

export const updateCatalogStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE']),
}).strict();

export const catalogIdParamsSchema = z.object({
  catalogId: z.uuid(),
}).strict();

export const catalogListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  keyword: z.string().trim().max(100).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  sortBy: z.enum(['name', 'createdAt', 'updatedAt']).default('name'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
}).strict();
