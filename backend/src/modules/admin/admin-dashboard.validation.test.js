import assert from 'node:assert/strict';
import test from 'node:test';
import { adminDashboardQuerySchema } from './admin-dashboard.validation.js';

test('Admin dashboard defaults to daily trend', () => {
  assert.deepEqual(adminDashboardQuerySchema.parse({}), { period: 'day' });
  assert.equal(adminDashboardQuerySchema.parse({ period: 'month' }).period, 'month');
});

test('Admin dashboard accepts a valid inclusive date range', () => {
  assert.deepEqual(adminDashboardQuerySchema.parse({
    period: 'day', from: '2026-12-01', to: '2026-12-22',
  }), { period: 'day', from: '2026-12-01', to: '2026-12-22' });
});

test('Admin dashboard rejects incomplete, malformed and reversed date ranges', () => {
  assert.equal(adminDashboardQuerySchema.safeParse({ from: '2026-12-01' }).success, false);
  assert.equal(adminDashboardQuerySchema.safeParse({ from: '2026-13-01', to: '2026-12-22' }).success, false);
  assert.equal(adminDashboardQuerySchema.safeParse({ from: '2026-12-22', to: '2026-12-01' }).success, false);
});

test('Admin dashboard caps date range and rejects unknown query fields', () => {
  assert.equal(adminDashboardQuerySchema.safeParse({
    from: '2026-01-01', to: '2026-04-01', period: 'day',
  }).success, false);
  assert.equal(adminDashboardQuerySchema.safeParse({ unexpected: 'true' }).success, false);
});
