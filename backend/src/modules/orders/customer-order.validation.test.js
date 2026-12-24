import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cancelCustomerOrderSchema,
  createCustomerOrderSchema,
  customerOrderIdParamsSchema,
  idempotencyKeySchema,
  listCustomerOrdersQuerySchema,
} from './customer-order.validation.js';

const valid = {
  addressId: 'd2719a5b-5a2e-4b71-9b0c-3a7dbe4b89f1',
  items: [{
    variantId: 'd2719a5b-5a2e-4b71-9b0c-3a7dbe4b89f2',
    quantity: 2,
    expectedUnitPrice: 450000,
    cartItemId: 'd2719a5b-5a2e-4b71-9b0c-3a7dbe4b89f3',
    cartItemUpdatedAt: '2026-12-14T08:30:00.000Z',
  }],
  coupon: { code: 'NNKB10' },
  expectedShippingFee: 30000,
};

test('checkout validation accepts the documented request', () => {
  assert.equal(createCustomerOrderSchema.safeParse(valid).success, true);
});

test('checkout validation rejects duplicate variants and incomplete cart snapshots', () => {
  const duplicate = { ...valid, items: [valid.items[0], { ...valid.items[0] }] };
  assert.equal(createCustomerOrderSchema.safeParse(duplicate).success, false);
  const incomplete = { ...valid, items: [{ ...valid.items[0], cartItemUpdatedAt: undefined }] };
  assert.equal(createCustomerOrderSchema.safeParse(incomplete).success, false);
});

test('checkout validation rejects negative prices, empty items and unknown fields', () => {
  assert.equal(createCustomerOrderSchema.safeParse({ ...valid, items: [] }).success, false);
  assert.equal(createCustomerOrderSchema.safeParse({
    ...valid, items: [{ ...valid.items[0], expectedUnitPrice: -1 }],
  }).success, false);
  assert.equal(createCustomerOrderSchema.safeParse({ ...valid, totalAmount: 1 }).success, false);
});

test('idempotency key must be a bounded opaque key', () => {
  assert.equal(idempotencyKeySchema.safeParse('checkout-2026-001').success, true);
  assert.equal(idempotencyKeySchema.safeParse('short').success, false);
  assert.equal(idempotencyKeySchema.safeParse('bad key value').success, false);
});


test('customer order list query applies defaults and validates filters', () => {
  assert.deepEqual(listCustomerOrdersQuerySchema.parse({}), {
    page: 1, limit: 10,
  });
  assert.deepEqual(listCustomerOrdersQuerySchema.parse({
    page: '2', limit: '25', status: 'PENDING_CONFIRMATION', paymentStatus: 'UNPAID',
  }), {
    page: 2, limit: 25, status: 'PENDING_CONFIRMATION', paymentStatus: 'UNPAID',
  });
  assert.equal(listCustomerOrdersQuerySchema.safeParse({ limit: '51' }).success, false);
  assert.equal(listCustomerOrdersQuerySchema.safeParse({ status: 'UNKNOWN' }).success, false);
  assert.equal(listCustomerOrdersQuerySchema.safeParse({ extra: 'value' }).success, false);
});

test('customer order ID and cancellation reason validation are strict', () => {
  assert.equal(customerOrderIdParamsSchema.safeParse({
    orderId: 'd2719a5b-5a2e-4b71-9b0c-3a7dbe4b89f1',
  }).success, true);
  assert.equal(customerOrderIdParamsSchema.safeParse({ orderId: 'not-a-uuid' }).success, false);
  assert.equal(cancelCustomerOrderSchema.safeParse({ reason: '  Changed my mind  ' }).data.reason, 'Changed my mind');
  assert.equal(cancelCustomerOrderSchema.safeParse({ reason: '   ' }).success, false);
  assert.equal(cancelCustomerOrderSchema.safeParse({}).success, false);
  assert.equal(cancelCustomerOrderSchema.safeParse({ reason: ' abcd ' }).success, false);
  assert.equal(cancelCustomerOrderSchema.safeParse({ reason: 'abcde' }).success, true);
  assert.equal(cancelCustomerOrderSchema.safeParse({ reason: 'x'.repeat(300) }).success, true);
  assert.equal(cancelCustomerOrderSchema.safeParse({ reason: 'x'.repeat(301) }).success, false);
});
