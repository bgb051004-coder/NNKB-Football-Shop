import test from 'node:test';
import assert from 'node:assert/strict';
import { createNotificationEventWriter } from './notification-events.service.js';

function createDatabase({ create } = {}) {
  const calls = [];
  const admins = [{ id: 'admin-a' }, { id: 'admin-b' }];
  return {
    calls,
    notification: {
      async create({ data }) {
        calls.push(data);
        return create ? create(data, calls.length) : { id: `notification-${calls.length}`, ...data };
      },
    },
    account: {
      async findMany(query) {
        assert.deepEqual(query.where, { role: 'ADMIN', status: 'ACTIVE' });
        assert.deepEqual(query.select, { id: true });
        return admins;
      },
    },
  };
}

test('notification event writer retries transient failures and persists the event once', async () => {
  const database = createDatabase({
    create(_data, call) {
      if (call === 1 || call === 2) throw Object.assign(new Error('temporary'), { code: 'ECONNRESET' });
      return { id: 'saved-notification' };
    },
  });
  const delays = [];
  const writer = createNotificationEventWriter({
    database,
    sleep: async (milliseconds) => delays.push(milliseconds),
    logger: { error() {} },
  });

  const result = await writer.createCustomerNotification({
    accountId: 'customer-a',
    type: 'ORDER_CREATED',
    title: 'Order created',
    content: 'Order is waiting.',
    relatedEntityType: 'ORDER',
    relatedEntityId: 'order-a',
    eventKey: 'ORDER_CREATED:order-a',
  });

  assert.deepEqual(delays, [100, 300]);
  assert.equal(database.calls.length, 3);
  assert.equal(result.created, true);
  assert.equal(database.calls[2].recipientRole, 'CUSTOMER');
});

test('notification event writer treats a unique event conflict as an idempotent duplicate', async () => {
  const database = createDatabase({
    create() {
      throw Object.assign(new Error('duplicate'), { code: 'P2002' });
    },
  });
  const writer = createNotificationEventWriter({
    database,
    sleep: async () => assert.fail('Duplicate events must not be retried.'),
    logger: { error() {} },
  });

  const result = await writer.createCustomerNotification({
    accountId: 'customer-a',
    type: 'ORDER_CREATED',
    title: 'Order created',
    content: 'Order is waiting.',
    eventKey: 'ORDER_CREATED:order-a',
  });

  assert.equal(result.duplicate, true);
  assert.equal(database.calls.length, 1);
});

test('notification event writer logs exhausted retries without throwing', async () => {
  const errors = [];
  const database = createDatabase({
    create() {
      throw Object.assign(new Error('database connection contains private data'), {
        name: 'DatabaseError\\npassword=secret',
        code: 'P1001\\nDATABASE_URL=postgres://user:secret@internal/db',
      });
    },
  });
  const writer = createNotificationEventWriter({
    database,
    sleep: async () => {},
    logger: { error: (...args) => errors.push(args) },
  });

  const result = await writer.createCustomerNotification({
    accountId: 'customer-a',
    type: 'ORDER_CREATED',
    title: 'Order created',
    content: 'Order is waiting.',
    eventKey: 'ORDER_CREATED:order-a',
  });

  assert.equal(result.created, false);
  assert.equal(database.calls.length, 3);
  assert.equal(errors.length, 1);
  assert.equal(JSON.stringify(errors).includes('private data'), false);
  assert.equal(JSON.stringify(errors).includes('secret'), false);
  assert.equal(JSON.stringify(errors).includes('eventKey'), false);
  assert.equal(errors[0][1].errorName, 'Error');
  assert.equal(errors[0][1].errorCode, 'UNKNOWN');
});

test('Admin notifications are broadcast only to active Admin recipients with a stable event key', async () => {
  const database = createDatabase();
  const writer = createNotificationEventWriter({
    database,
    sleep: async () => {},
    logger: { error() {} },
  });

  const result = await writer.createAdminNotification({
    type: 'ORDER',
    title: 'New order',
    content: 'A new order is waiting.',
    relatedEntityType: 'ORDER',
    relatedEntityId: 'order-a',
    eventKey: 'ORDER_CREATED:order-a',
  });

  assert.equal(result.createdCount, 2);
  assert.equal(database.calls.length, 2);
  assert.deepEqual(database.calls.map((item) => item.recipientRole), ['ADMIN', 'ADMIN']);
  assert.deepEqual(database.calls.map((item) => item.eventKey), [
    'ORDER_CREATED:order-a',
    'ORDER_CREATED:order-a',
  ]);
});


test('AuditLog writer retries independently and does not throw after the final failure', async () => {
  let attempts = 0;
  const errors = [];
  const database = {
    ...createDatabase(),
    auditLog: {
      async create({ data }) {
        attempts += 1;
        if (attempts < 3) {
          throw Object.assign(new Error('temporary'), { code: 'P1001' });
        }
        return { id: 'audit-1', ...data };
      },
    },
  };
  const writer = createNotificationEventWriter({
    database,
    sleep: async () => {},
    logger: { error: (...args) => errors.push(args) },
  });

  const result = await writer.writeAuditLog({
    action: 'ADMIN_ORDER_CONFIRMED',
    entityType: 'ORDER',
    result: 'SUCCESS',
  });

  assert.equal(attempts, 3);
  assert.equal(result.created, true);
  assert.equal(errors.length, 0);
});


test('inventory notification is emitted only when stock crosses into low or empty state', async () => {
  const database = createDatabase();
  const writer = createNotificationEventWriter({
    database,
    sleep: async () => {},
    logger: { error() {} },
  });

  const stillLow = await writer.notifyInventoryThresholdCrossing({
    adjustmentId: 'adjustment-a',
    variantId: 'variant-a',
    productCode: 'SP-000001',
    productName: 'Home Shirt',
    size: 'M',
    quantityBefore: 4,
    quantityAfter: 3,
    threshold: 5,
  });
  assert.equal(stillLow.skipped, true);
  assert.equal(database.calls.length, 0);

  const low = await writer.notifyInventoryThresholdCrossing({
    adjustmentId: 'adjustment-b',
    variantId: 'variant-a',
    productCode: 'SP-000001',
    productName: 'Home Shirt',
    size: 'M',
    quantityBefore: 7,
    quantityAfter: 5,
    threshold: 5,
  });
  assert.equal(low.createdCount, 2);
  assert.equal(database.calls[0].type, 'INVENTORY');
  assert.equal(database.calls[0].relatedEntityType, 'PRODUCT_VARIANT');
  assert.equal(database.calls[0].relatedEntityId, 'variant-a');

  const empty = await writer.notifyInventoryThresholdCrossing({
    adjustmentId: 'adjustment-c',
    variantId: 'variant-a',
    productCode: 'SP-000001',
    productName: 'Home Shirt',
    size: 'M',
    quantityBefore: 1,
    quantityAfter: 0,
    threshold: 5,
  });
  assert.equal(empty.createdCount, 2);
  assert.match(database.calls[2].title, /hết hàng/);
});


test('AuditLog writer exhausts three attempts without throwing or blocking callers', async () => {
  let attempts = 0;
  const errors = [];
  const database = {
    ...createDatabase(),
    auditLog: {
      async create() {
        attempts += 1;
        throw Object.assign(new Error('database unavailable'), { code: 'P1001' });
      },
    },
  };
  const writer = createNotificationEventWriter({
    database,
    sleep: async () => {},
    logger: { error: (...args) => errors.push(args) },
  });

  const result = await writer.writeAuditLog({
    action: 'ADMIN_PROFILE_UPDATED',
    entityType: 'ACCOUNT',
  });

  assert.deepEqual(result, { created: false, failed: true });
  assert.equal(attempts, 3);
  assert.equal(errors.length, 1);
});


test('Admin recipient lookup retries transient database failures', async () => {
  const database = createDatabase();
  let lookups = 0;
  const originalFindMany = database.account.findMany;
  database.account.findMany = async (query) => {
    lookups += 1;
    if (lookups < 3) throw Object.assign(new Error('temporary'), { code: 'P1001' });
    return originalFindMany(query);
  };
  const delays = [];
  const writer = createNotificationEventWriter({
    database,
    sleep: async (milliseconds) => delays.push(milliseconds),
    logger: { error() {} },
  });

  const result = await writer.createAdminNotification({
    type: 'ORDER',
    title: 'New order',
    content: 'Order created.',
    eventKey: 'ORDER_CREATED:order-retry',
  });

  assert.equal(lookups, 3);
  assert.deepEqual(delays, [100, 300]);
  assert.equal(result.createdCount, 2);
});

test('a failing listener neither hides the saved notification nor saves it twice', async () => {
  let writes = 0;
  const errors = [];
  const writer = createNotificationEventWriter({
    database: {
      account: {},
      notification: { create: async ({ data }) => { writes += 1; return { id: 'n1', ...data }; } },
    },
    logger: { error: (message) => errors.push(message) },
    onCreated: () => { throw new Error('listener failed'); },
  });
  const result = await writer.createCustomerNotification({
    accountId: 'a', type: 'ORDER_CREATED', title: 'T', content: 'C', eventKey: 'K',
  });
  assert.equal(result.created, true);
  assert.equal(writes, 1);
  assert.equal(errors.length, 1);
});
