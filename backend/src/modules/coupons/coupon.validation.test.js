import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adminCouponListQuerySchema, couponListQuerySchema, createCouponSchema,
  updateCouponSchema, updateCouponStatusSchema, validateCouponSchema,
} from './coupon.validation.js';

const validCoupon = {
  code: ' nnkb10 ', description: 'Discount', discountType: 'PERCENTAGE',
  discountValue: 10, minOrderAmount: 100000, maxDiscountAmount: 50000,
  startAt: '2026-12-01T00:00:00.000Z', endAt: '2027-01-01T00:00:00.000Z',
  usageLimit: 100,
};

test('Coupon request schemas apply pagination defaults and normalize input', () => {
  assert.deepEqual(couponListQuerySchema.parse({}), { page: 1, limit: 10 });
  assert.equal(adminCouponListQuerySchema.parse({ status: 'ACTIVE', limit: '15' }).limit, 15);
  assert.equal(validateCouponSchema.parse({ code: ' NNKB10 ' }).code, 'NNKB10');
  assert.deepEqual(validateCouponSchema.parse({ code: 'NNKB10', cartItemIds: ['d2719a5b-5a2e-4b71-9b0c-3a7dbe4b89f3'] }).cartItemIds, ['d2719a5b-5a2e-4b71-9b0c-3a7dbe4b89f3']);
  assert.equal(validateCouponSchema.safeParse({ code: 'NNKB10', cartItemIds: [] }).success, false);
  assert.equal(validateCouponSchema.safeParse({ code: 'NNKB10', cartItemIds: ['d2719a5b-5a2e-4b71-9b0c-3a7dbe4b89f3', 'd2719a5b-5a2e-4b71-9b0c-3a7dbe4b89f3'] }).success, false);
});

test('Coupon create accepts a valid percentage coupon and rejects invalid ranges', () => {
  assert.equal(createCouponSchema.safeParse(validCoupon).success, true);
  assert.equal(createCouponSchema.safeParse({ ...validCoupon, discountValue: 101 }).success, false);
  assert.equal(createCouponSchema.safeParse({ ...validCoupon, startAt: validCoupon.endAt }).success, false);
  assert.equal(createCouponSchema.safeParse({ ...validCoupon, maxDiscountAmount: 100, discountType: 'FIXED_AMOUNT' }).success, false);
});

test('Coupon create rejects unknown fields and malformed codes', () => {
  assert.equal(createCouponSchema.safeParse({ ...validCoupon, usedCount: 0 }).success, false);
  assert.equal(createCouponSchema.safeParse({ ...validCoupon, code: 'coupon with spaces' }).success, false);
  assert.equal(createCouponSchema.safeParse({ ...validCoupon, code: '!!!' }).success, false);
});

test('Coupon update requires at least one editable field and forbids protected fields', () => {
  assert.equal(updateCouponSchema.safeParse({ description: 'Updated' }).success, true);
  assert.equal(updateCouponSchema.safeParse({}).success, false);
  assert.equal(updateCouponSchema.safeParse({ code: 'NEWCODE' }).success, false);
  assert.equal(updateCouponSchema.safeParse({ usedCount: 0 }).success, false);
});

test('Coupon status accepts only ACTIVE or INACTIVE', () => {
  assert.equal(updateCouponStatusSchema.safeParse({ status: 'INACTIVE' }).success, true);
  assert.equal(updateCouponStatusSchema.safeParse({ status: 'DELETED' }).success, false);
});
