import { z } from 'zod';

const uuidSchema = z.uuid();
const kitTypeSchema = z.enum(['HOME', 'AWAY', 'THIRD', 'UNKNOWN']);
const viewTypeSchema = z.enum(['FRONT', 'BACK', 'SIDE', 'UNKNOWN']);

export const tryOnAssetListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(30),
  clubCode: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,20}$/).optional(),
  kitType: kitTypeSchema.optional(),
  viewType: viewTypeSchema.optional(),
  isActive: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
}).strict();

export const tryOnProductParamsSchema = z.object({
  productId: uuidSchema,
}).strict();

export const replaceProductTryOnAssetsSchema = z.object({
  assets: z.array(z.object({
    assetId: uuidSchema,
    isDefault: z.boolean(),
    displayOrder: z.number().int().min(0).max(1000),
  }).strict()).max(20),
}).strict().superRefine(({ assets }, context) => {
  const ids = assets.map(({ assetId }) => assetId);
  if (new Set(ids).size !== ids.length) {
    context.addIssue({
      code: 'custom',
      path: ['assets'],
      message: 'Asset IDs must not contain duplicates.',
    });
  }

  if (assets.length > 0 && assets.filter(({ isDefault }) => isDefault).length !== 1) {
    context.addIssue({
      code: 'custom',
      path: ['assets'],
      message: 'Exactly one asset must be marked as default.',
    });
  }
});
