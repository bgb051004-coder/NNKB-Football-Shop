import assert from 'node:assert/strict';
import test from 'node:test';
import {
  auditLogParamsSchema,
  auditLogQuerySchema,
} from './audit-log.validation.js';

test('audit log query defaults pagination and accepts supported filters', () => {
  assert.deepEqual(auditLogQuerySchema.parse({}), { format: 'xlsx', page: 1, limit: 10 });
  assert.deepEqual(auditLogQuerySchema.parse({
    page: '2',
    limit: '15',
    action: 'ADMIN_ORDER_CONFIRMED',
    result: 'SUCCESS',
    entityType: 'ORDER',
    keyword: '  DH-000001  ',
    from: '2026-01-01',
    to: '2026-01-31',
  }), {
    format: 'xlsx',
    page: 2,
    limit: 15,
    action: 'ADMIN_ORDER_CONFIRMED',
    result: 'SUCCESS',
    entityType: 'ORDER',
    keyword: 'DH-000001',
    from: '2026-01-01',
    to: '2026-01-31',
  });
});

test('audit log query rejects unsupported limit, invalid enum, date range and unknown fields', () => {
  for (const query of [
    { limit: '20' },
    { result: 'OK' },
    { from: '2026-02-30', to: '2026-03-01' },
    { from: '2026-02-01' },
    { from: '2026-02-02', to: '2026-02-01' },
    { unexpected: 'value' },
  ]) {
    assert.equal(auditLogQuerySchema.safeParse(query).success, false);
  }
});

test('audit log params require a UUID', () => {
  assert.equal(auditLogParamsSchema.safeParse({ auditLogId: 'invalid' }).success, false);
  assert.equal(auditLogParamsSchema.safeParse({
    auditLogId: '550e8400-e29b-41d4-a716-446655440000',
  }).success, true);
});
