
import { z } from 'zod';

import { normalizeKeyword } from '../../utils/search-text.js';

const uuidSchema = z.uuid();

const MAX_INT_VALUE = 2_147_483_647;

const priceSchema = z.preprocess(
  (value) => {
    if (typeof value === 'string' && value.trim() === '') {
      return Number.NaN;
    }

    return value;
  },
  z.coerce.number()
    .int('Price must be an integer.')
    .min(0, 'Price must not be negative.')
    .max(MAX_INT_VALUE, `Price must not exceed ${MAX_INT_VALUE}.`)
);

export const publicProductListQuerySchema = z.object({
  page: z.coerce.number()
    .int()
    .min(1)
    .default(1),

  limit: z.coerce.number()
    .int()
    .min(1)
    .max(100)
    .default(10),

  keyword: z.string()
    .trim()
    .min(1)
    .max(100)
    .optional(),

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

  tryOn: z.literal('true').transform(() => true).optional(),

  minPrice: priceSchema.optional(),
  maxPrice: priceSchema.optional(),

  sortBy: z.enum([
    'name',
    'price',
    'createdAt',
  ]).default('createdAt'),

  sortOrder: z.enum([
    'asc',
    'desc',
  ]).default('desc'),
}).strict().refine(
  (query) =>
    query.minPrice === undefined ||
    query.maxPrice === undefined ||
    query.minPrice <= query.maxPrice,
  {
    message: 'minPrice must not exceed maxPrice.',
    path: ['minPrice'],
  }
);

export const publicProductSuggestQuerySchema = z.object({
  q: z.string()
    .trim()
    .max(100)
    .refine(
      (value) => normalizeKeyword(value).length >= 2,
      'Search text must contain at least 2 characters.'
    ),

  limit: z.coerce.number()
    .int()
    .min(1)
    .max(8)
    .default(8),
}).strict();

export const publicProductIdParamsSchema = z.object({
  productId: uuidSchema,
}).strict();
