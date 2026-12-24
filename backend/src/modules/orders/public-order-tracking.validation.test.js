import assert from 'node:assert/strict';
import test from 'node:test';
import { trackOrderQuerySchema } from './public-order-tracking.validation.js';

test('order tracking query normalizes the order code and phone', () => {
  assert.deepEqual(
    trackOrderQuerySchema.parse({ orderCode: ' dh-000001 ', phone: '+84 912.345.678' }),
    { orderCode: 'DH-000001', phone: '0912345678' }
  );
});

test('order tracking query requires both fields and rejects malformed input', () => {
  const valid = { orderCode: 'DH-000001', phone: '0912345678' };
  assert.equal(trackOrderQuerySchema.safeParse({ orderCode: valid.orderCode }).success, false);
  assert.equal(trackOrderQuerySchema.safeParse({ phone: valid.phone }).success, false);
  assert.equal(trackOrderQuerySchema.safeParse({ ...valid, phone: '123' }).success, false);
  assert.equal(trackOrderQuerySchema.safeParse({ ...valid, orderCode: 'DH_%' }).success, false);
  assert.equal(trackOrderQuerySchema.safeParse({ ...valid, orderCode: ['DH-000001', 'DH-000002'] }).success, false);
  assert.equal(trackOrderQuerySchema.safeParse({ ...valid, extra: '1' }).success, false);
});
