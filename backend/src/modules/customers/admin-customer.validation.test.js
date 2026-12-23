import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adminCustomerIdParamsSchema,
  adminCustomerListQuerySchema,
  adminCustomerOrdersQuerySchema,
  updateAdminCustomerStatusSchema,
} from './admin-customer.validation.js';

test('Admin customer list validates pagination, keyword, status and sort', () => {
  assert.deepEqual(adminCustomerListQuerySchema.parse({}), {
    page: 1, limit: 10, sort: 'newest',
  });
  assert.equal(adminCustomerListQuerySchema.parse({
    page: '2', limit: '15', keyword: '  Nguyen  ', status: 'LOCKED', sort: 'oldest',
  }).keyword, 'Nguyen');
  assert.equal(adminCustomerListQuerySchema.safeParse({ status: 'DELETED' }).success, false);
  assert.equal(adminCustomerListQuerySchema.safeParse({ unknown: 'x' }).success, false);
});

test('Admin customer IDs must be UUIDs', () => {
  assert.equal(adminCustomerIdParamsSchema.safeParse({ customerId: 'not-a-uuid' }).success, false);
});

test('Admin customer order query validates status and pagination', () => {
  assert.equal(adminCustomerOrdersQuerySchema.parse({}).limit, 10);
  assert.equal(adminCustomerOrdersQuerySchema.safeParse({ paymentStatus: 'PENDING' }).success, false);
});

test('Lock requires a non-empty reason; unlock reason is optional', () => {
  assert.equal(updateAdminCustomerStatusSchema.safeParse({ status: 'LOCKED' }).success, false);
  assert.equal(updateAdminCustomerStatusSchema.safeParse({ status: 'LOCKED', reason: '  ' }).success, false);
  assert.equal(updateAdminCustomerStatusSchema.parse({ status: 'LOCKED', reason: 'Fraud risk' }).reason, 'Fraud risk');
  assert.equal(updateAdminCustomerStatusSchema.parse({ status: 'ACTIVE' }).status, 'ACTIVE');
  assert.equal(updateAdminCustomerStatusSchema.safeParse({ status: 'ACTIVE', extra: true }).success, false);
});
