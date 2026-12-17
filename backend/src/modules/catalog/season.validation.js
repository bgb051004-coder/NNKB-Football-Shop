import { z } from 'zod';

const nameSchema = z.string()
  .trim()
  .min(1, 'Name is required.')
  .max(100, 'Name must not exceed 100 characters.');

const descriptionSchema = z.string()
  .max(2000, 'Description must not exceed 2000 characters.')
  .nullable()
  .optional();

const yearSchema = z.number().int('Year must be an integer.');

export const createSeasonSchema = z.object({
  name: nameSchema,
  description: descriptionSchema,
  startYear: yearSchema,
  endYear: yearSchema,
}).strict().refine(
  (value) => value.startYear <= value.endYear,
  {
    path: ['endYear'],
    message: 'endYear must be greater than or equal to startYear.',
  }
);

export const updateSeasonSchema = z.object({
  name: nameSchema.optional(),
  description: descriptionSchema,
  startYear: yearSchema.optional(),
  endYear: yearSchema.optional(),
}).strict().refine(
  (value) => value.name !== undefined
    || value.description !== undefined
    || value.startYear !== undefined
    || value.endYear !== undefined,
  { message: 'At least one field must be provided.' }
);

export const seasonIdParamsSchema = z.object({
  seasonId: z.uuid(),
}).strict();
