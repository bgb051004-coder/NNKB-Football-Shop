import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adminOrderIdParamsSchema,
  rejectAdminOrderSchema,
} from './admin-order.validation.js';

test('Admin order reject validation accepts UUID and a trimmed reason', () => {
  const orderId = 'f1a9f49e-37d7-4d88-8e43-04a7b85c13e2';
  assert.deepEqual(
    adminOrderIdParamsSchema.parse({ orderId }),
    { orderId }
  );
  assert.deepEqual(
    rejectAdminOrderSchema.parse({ reason: '  Hết hàng thực tế  ' }),
    { reason: 'Hết hàng thực tế' }
  );
});

test('Admin order reject validation rejects missing, blank and oversized reasons', () => {
  assert.equal(rejectAdminOrderSchema.safeParse({}).success, false);
  assert.equal(rejectAdminOrderSchema.safeParse({ reason: '   ' }).success, false);
  assert.equal(rejectAdminOrderSchema.safeParse({ reason: 'x'.repeat(1001) }).success, false);
  assert.equal(rejectAdminOrderSchema.safeParse({ reason: 'reason', extra: true }).success, false);
});

test('Admin order params validation rejects malformed UUID', () => {
  assert.equal(adminOrderIdParamsSchema.safeParse({ orderId: 'not-a-uuid' }).success, false);
});
