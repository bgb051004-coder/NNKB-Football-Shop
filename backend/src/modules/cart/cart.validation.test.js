import assert from 'node:assert/strict';
import test from 'node:test';
import { addCartItemSchema, cartIdempotencyKeySchema, syncCartSchema, updateCartItemSchema } from './cart.validation.js';

test('cart item validation accepts positive bounded quantities', () => {
  assert.equal(addCartItemSchema.safeParse({ variantId: '00000000-0000-4000-8000-000000000001', quantity: 2 }).success, true);
  assert.equal(updateCartItemSchema.safeParse({ quantity: 1 }).success, true);
});

test('cart item validation rejects invalid quantities and unknown fields', () => {
  assert.equal(addCartItemSchema.safeParse({ variantId: '00000000-0000-4000-8000-000000000001', quantity: 0 }).success, false);
  assert.equal(updateCartItemSchema.safeParse({ quantity: 1, customerId: 'x' }).success, false);
});

test('cart sync validation accepts guest cart items and rejects duplicate shape errors', () => {
  assert.equal(syncCartSchema.safeParse({ items: [{ variantId: '00000000-0000-4000-8000-000000000001', quantity: 2 }] }).success, true);
  assert.equal(syncCartSchema.safeParse({ items: [{ variantId: 'bad', quantity: 2 }] }).success, false);
});

test('cart sync idempotency key is bounded and opaque', () => {
  assert.equal(cartIdempotencyKeySchema.safeParse('guest-cart-2026-12').success, true);
  assert.equal(cartIdempotencyKeySchema.safeParse('short').success, false);
  assert.equal(cartIdempotencyKeySchema.safeParse('bad key with spaces').success, false);
});
