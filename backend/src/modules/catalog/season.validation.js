import { z } from 'zod';

const descriptionSchema = z.string()
  .max(2000, 'Description must not exceed 2000 characters.')
  .nullable()
  .optional();

const yearSchema = z.number().int('Year must be an integer.').min(1900).max(2200);

function expectedSeasonName(seasonType, startYear, endYear) {
  return seasonType === 'CLUB'
    ? `${startYear}/${String(endYear).slice(-2)}`
    : String(startYear);
}

const seasonFields = {
  seasonType: z.enum(['CLUB', 'NATIONAL']).default('CLUB'),
  startYear: yearSchema,
  endYear: yearSchema,
  description: descriptionSchema,
};

export const createSeasonSchema = z.object({
  ...seasonFields,
  name: z.string().trim().min(1).max(100).optional(),
}).strict().superRefine((value, context) => {
  const validRange = value.seasonType === 'CLUB'
    ? value.endYear === value.startYear + 1
    : value.endYear === value.startYear;
  if (!validRange) {
    context.addIssue({
      code: 'custom',
      path: ['endYear'],
      message: value.seasonType === 'CLUB'
        ? 'Club season must span consecutive years (e.g. 2025/26).'
        : 'National-team season must use the same start and end year.',
    });
    return;
  }
  const expected = expectedSeasonName(value.seasonType, value.startYear, value.endYear);
  if (value.name !== undefined && value.name !== expected) {
    context.addIssue({
      code: 'custom',
      path: ['name'],
      message: `Season name must be ${expected} for this season type.`,
    });
  }
});

export const updateSeasonSchema = z.object({
  seasonType: z.enum(['CLUB', 'NATIONAL']).optional(),
  startYear: yearSchema.optional(),
  endYear: yearSchema.optional(),
  description: descriptionSchema,
}).strict().refine(
  (value) => value.seasonType !== undefined
    || value.description !== undefined
    || value.startYear !== undefined
    || value.endYear !== undefined,
  { message: 'At least one field must be provided.' }
);

export const seasonIdParamsSchema = z.object({
  seasonId: z.uuid(),
}).strict();
