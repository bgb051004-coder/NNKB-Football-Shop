import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adminCancelOrderSchema,
  adminDeliveryFailureSchema,
  adminOrderIdParamsSchema,
  listAdminOrdersQuerySchema,
  rejectAdminOrderSchema,
} from './admin-order.validation.js';

test('Admin order params validation accepts UUID and rejects malformed IDs', () => {
  const orderId = 'f1a9f49e-37d7-4d88-8e43-04a7b85c13e2';
  assert.deepEqual(adminOrderIdParamsSchema.parse({ orderId }), { orderId });
  assert.equal(adminOrderIdParamsSchema.safeParse({ orderId: 'not-a-uuid' }).success, false);
});

test('Admin order reject validation accepts a trimmed reason and rejects invalid bodies', () => {
  assert.deepEqual(rejectAdminOrderSchema.parse({ reason: '  Hết hàng thực tế  ' }), { reason: 'Hết hàng thực tế' });
  assert.equal(rejectAdminOrderSchema.safeParse({}).success, false);
  assert.equal(rejectAdminOrderSchema.safeParse({ reason: '   ' }).success, false);
  assert.equal(rejectAdminOrderSchema.safeParse({ reason: 'x'.repeat(1001) }).success, false);
  assert.equal(rejectAdminOrderSchema.safeParse({ reason: 'reason', extra: true }).success, false);
});

test('Admin delivery failure validation requires a trimmed reason', () => {
  assert.deepEqual(adminDeliveryFailureSchema.parse({ reason: '  Không liên hệ được  ' }), { reason: 'Không liên hệ được' });
  assert.equal(adminDeliveryFailureSchema.safeParse({}).success, false);
  assert.equal(adminDeliveryFailureSchema.safeParse({ reason: '  ' }).success, false);
  assert.equal(adminDeliveryFailureSchema.safeParse({ reason: 'x'.repeat(1001) }).success, false);
  assert.equal(adminDeliveryFailureSchema.safeParse({ reason: 'x', extra: true }).success, false);
});

test('Admin delivery-failure cancellation validation requires a trimmed reason', () => {
  assert.deepEqual(adminCancelOrderSchema.parse({ reason: '  Giao thất bại đủ 3 lần  ' }), { reason: 'Giao thất bại đủ 3 lần' });
  assert.equal(adminCancelOrderSchema.safeParse({}).success, false);
  assert.equal(adminCancelOrderSchema.safeParse({ reason: '   ' }).success, false);
  assert.equal(adminCancelOrderSchema.safeParse({ reason: 'x'.repeat(1001) }).success, false);
  assert.equal(adminCancelOrderSchema.safeParse({ reason: 'x', extra: true }).success, false);
});


test('Admin order list query validation applies pagination defaults and accepts supported filters', () => {
  assert.deepEqual(listAdminOrdersQuerySchema.parse({}), {
    page: 1, limit: 10, sortBy: 'createdAt', sortOrder: 'desc',
  });
  assert.deepEqual(listAdminOrdersQuerySchema.parse({
    page: '2',
    limit: '20',
    keyword: '  DH-000123  ',
    status: 'SHIPPING',
    paymentStatus: 'UNPAID',
    dateFrom: '2026-12-01T00:00:00.000Z',
    dateTo: '2026-12-22T23:59:59.999Z',
    sortBy: 'totalAmount',
    sortOrder: 'asc',
  }), {
    page: 2,
    limit: 20,
    keyword: 'DH-000123',
    status: 'SHIPPING',
    paymentStatus: 'UNPAID',
    dateFrom: '2026-12-01T00:00:00.000Z',
    dateTo: '2026-12-22T23:59:59.999Z',
    sortBy: 'totalAmount',
    sortOrder: 'asc',
  });
  assert.equal(listAdminOrdersQuerySchema.safeParse({ limit: '51' }).success, false);
  assert.equal(listAdminOrdersQuerySchema.safeParse({ status: 'INVALID' }).success, false);
  assert.equal(listAdminOrdersQuerySchema.safeParse({
    dateFrom: '2026-12-23T00:00:00.000Z',
    dateTo: '2026-12-22T00:00:00.000Z',
  }).success, false);
  assert.equal(listAdminOrdersQuerySchema.safeParse({ unknown: 'field' }).success, false);
});
