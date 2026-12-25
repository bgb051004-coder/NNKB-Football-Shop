import assert from 'node:assert/strict';
import test from 'node:test';
import { AppError } from '../../utils/app-error.js';
import { buildCouponPreview } from './coupon-preview.js';

test('coupon preview reports the discount of a valid coupon', async () => {
  const preview = await buildCouponPreview('nnkb10', async () => ({
    coupon: { id: 'internal-id', code: 'NNKB10', discountAmount: '90000' },
    subtotal: '900000',
  }));
  assert.deepEqual(preview, {
    valid: true, reasonCode: null, message: 'Mã giảm giá hợp lệ.',
    code: 'NNKB10', discountAmount: '90000', subtotal: '900000',
  });
});

test('coupon preview explains why a coupon cannot be used', async () => {
  for (const code of [
    'CART_EMPTY', 'CART_NOT_CHECKOUT_READY', 'COUPON_NOT_FOUND', 'COUPON_INACTIVE',
    'COUPON_NOT_STARTED', 'COUPON_EXPIRED', 'COUPON_EXHAUSTED', 'MIN_ORDER_AMOUNT_NOT_MET',
  ]) {
    const preview = await buildCouponPreview(' nnkb10 ', async () => {
      throw new AppError(409, code, 'Internal English message.');
    });
    assert.equal(preview.valid, false);
    assert.equal(preview.reasonCode, code);
    assert.equal(preview.code, 'NNKB10');
    assert.equal(preview.discountAmount, '0');
    assert.ok(preview.message.length > 0);
    assert.notEqual(preview.message, 'Internal English message.');
  }
});

test('coupon preview does not hide unexpected errors', async () => {
  const databaseError = new Error('connection lost');
  await assert.rejects(buildCouponPreview('X', async () => { throw databaseError; }), databaseError);
  const otherAppError = new AppError(503, 'SOMETHING_ELSE', 'Unavailable.');
  await assert.rejects(buildCouponPreview('X', async () => { throw otherAppError; }), otherAppError);
});
