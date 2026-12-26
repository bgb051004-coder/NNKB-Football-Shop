import { z } from 'zod';

const money = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
const dateTime = z.iso.datetime({ offset: true });
const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
};

export const validateCouponSchema = z.object({
  code: z.string().trim().min(1).max(50),
  cartItemIds: z.array(z.uuid()).min(1).max(50).optional().refine(
    (ids) => !ids || new Set(ids).size === ids.length,
    { message: 'Cart item IDs must be unique.' }
  ),
}).strict();

export const couponListQuerySchema = z.object({
  ...pagination,
}).strict();

export const adminCouponListQuerySchema = z.object({
  ...pagination,
  keyword: z.string().trim().min(1).max(50).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  discountType: z.enum(['PERCENTAGE', 'FIXED_AMOUNT']).optional(),
  sort: z.enum(['endingSoon', 'newest', 'oldest']).default('endingSoon'),
}).strict();

export const couponIdParamsSchema = z.object({ couponId: z.uuid() }).strict();

export const createCouponSchema = z.object({
  code: z.string().trim().min(1).max(50).regex(/^[A-Za-z0-9_-]+$/),
  description: z.string().trim().max(2000).nullable().optional(),
  discountType: z.enum(['PERCENTAGE', 'FIXED_AMOUNT']),
  discountValue: money.refine((value) => value > 0),
  minOrderAmount: money.default(0),
  maxDiscountAmount: money.nullable().optional(),
  startAt: dateTime,
  endAt: dateTime,
  usageLimit: z.number().int().min(1).max(2147483647).nullable().optional(),
}).strict().refine((value) => new Date(value.startAt) < new Date(value.endAt), {
  message: 'startAt must be earlier than endAt.', path: ['endAt'],
}).refine((value) => value.discountType !== 'PERCENTAGE' || value.discountValue <= 100, {
  message: 'Percentage discount cannot exceed 100.', path: ['discountValue'],
}).refine((value) => value.maxDiscountAmount == null || value.discountType === 'PERCENTAGE', {
  message: 'maxDiscountAmount is only valid for percentage discounts.', path: ['maxDiscountAmount'],
});

export const updateCouponSchema = z.object({
  description: z.string().trim().max(2000).nullable().optional(),
  discountType: z.enum(['PERCENTAGE', 'FIXED_AMOUNT']).optional(),
  discountValue: money.refine((value) => value > 0).optional(),
  minOrderAmount: money.optional(),
  maxDiscountAmount: money.nullable().optional(),
  startAt: dateTime.optional(),
  endAt: dateTime.optional(),
  usageLimit: z.number().int().min(1).max(2147483647).nullable().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, {
  message: 'At least one editable field must be provided.',
}).refine((value) => value.discountType !== 'PERCENTAGE' || value.discountValue === undefined || value.discountValue <= 100, {
  message: 'Percentage discount cannot exceed 100.', path: ['discountValue'],
});

export const updateCouponStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE']),
}).strict();
