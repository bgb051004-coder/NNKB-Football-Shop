import test from 'node:test';
import assert from 'node:assert/strict';
import { createAdminNotificationJobs } from './admin-notification-jobs.runtime.js';

test('overdue order scan sends one stable Admin event for each pending order older than 24 hours', async () => {
  const cutoffNow = new Date('2026-12-23T12:00:00.000Z');
  let query;
  const notifications = [];
  const jobs = createAdminNotificationJobs({
    orderRepository: {
      async findMany(value) {
        query = value;
        return [
          { id: 'order-a', orderCode: 'DH-000001' },
          { id: 'order-b', orderCode: 'DH-000002' },
        ];
      },
    },
    notificationWriter: {
      async createAdminNotification(value) {
        notifications.push(value);
      },
    },
    now: () => cutoffNow,
    logger: { error() {} },
  });

  const count = await jobs.runNow();

  assert.equal(count, 2);
  assert.equal(query.where.status, 'PENDING_CONFIRMATION');
  assert.equal(
    query.where.createdAt.lte.toISOString(),
    '2026-12-22T12:00:00.000Z'
  );
  assert.deepEqual(notifications.map((item) => item.eventKey), [
    'ORDER_PENDING_OVERDUE:order-a',
    'ORDER_PENDING_OVERDUE:order-b',
  ]);
  assert.ok(notifications.every((item) => item.type === 'ORDER'));
  assert.ok(notifications.every((item) => item.relatedEntityType === 'ORDER'));
  jobs.stop();
});

test('overdue order scan logs query failures without rejecting the scheduler callback', async () => {
  const logged = [];
  const jobs = createAdminNotificationJobs({
    orderRepository: {
      async findMany() {
        throw Object.assign(new Error('private database details'), { code: 'P1001' });
      },
    },
    notificationWriter: { async createAdminNotification() {} },
    logger: { error: (...args) => logged.push(args) },
  });

  assert.equal(await jobs.runNow(), 0);
  assert.equal(logged.length, 1);
  assert.equal(JSON.stringify(logged).includes('private database details'), false);
  jobs.stop();
});

test('scheduler starts one polling timer and clears it on stop', () => {
  let timerCallback;
  let interval = 0;
  let cleared = null;
  const jobs = createAdminNotificationJobs({
    orderRepository: { async findMany() { return []; } },
    notificationWriter: { async createAdminNotification() {} },
    setIntervalFn(callback, milliseconds) {
      timerCallback = callback;
      interval = milliseconds;
      return { unref() {} };
    },
    clearIntervalFn(timer) {
      cleared = timer;
    },
    logger: { error() {} },
  });

  jobs.start();
  jobs.start();
  assert.equal(interval, 15 * 60 * 1000);
  assert.equal(typeof timerCallback, 'function');
  jobs.stop();
  assert.ok(cleared);
  jobs.start();
  assert.equal(cleared !== null, true);
});
