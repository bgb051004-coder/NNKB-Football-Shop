import assert from 'node:assert/strict';
import test from 'node:test';
import {
  bulkDeleteNotificationsSchema,
  notificationParamsSchema,
  notificationQuerySchema,
} from './notification.validation.js';

test('notification query defaults pagination and coerces supported filters', () => {
  assert.deepEqual(notificationQuerySchema.parse({}), {
    page: 1,
    limit: 10,
  });
  assert.deepEqual(notificationQuerySchema.parse({
    page: '2',
    limit: '50',
    type: 'ORDER_CREATED',
    isRead: 'false',
  }), {
    page: 2,
    limit: 50,
    type: 'ORDER_CREATED',
    isRead: false,
  });
});

test('notification query rejects invalid pagination, filter and unknown fields', () => {
  for (const query of [
    { page: '0' },
    { limit: '101' },
    { isRead: 'yes' },
    { extra: 'not-allowed' },
  ]) {
    assert.equal(notificationQuerySchema.safeParse(query).success, false);
  }
});

test('notification params and bulk-delete body require valid UUIDs and bounded non-empty arrays', () => {
  assert.equal(notificationParamsSchema.safeParse({ notificationId: 'not-a-uuid' }).success, false);
  assert.equal(bulkDeleteNotificationsSchema.safeParse({ notificationIds: [] }).success, false);
  assert.equal(bulkDeleteNotificationsSchema.safeParse({
    notificationIds: ['not-a-uuid'],
  }).success, false);
  assert.equal(bulkDeleteNotificationsSchema.safeParse({
    notificationIds: ['550e8400-e29b-41d4-a716-446655440000'],
  }).success, true);
});
