import test from 'node:test';
import assert from 'node:assert/strict';
import { createSecurityEventRecorder } from './security-events.service.js';

function createWriter({ auditCreated = true } = {}) {
  const auditEvents = [];
  const adminNotifications = [];
  return {
    auditEvents,
    adminNotifications,
    writer: {
      async writeAuditLog(data) {
        auditEvents.push(data);
        return { created: auditCreated, failed: !auditCreated };
      },
      async createAdminNotification(data) {
        adminNotifications.push(data);
        return { createdCount: 1, failed: false };
      },
    },
  };
}

test('Admin login security alert triggers at five consecutive failures and resets after success', async () => {
  const state = createWriter();
  let currentTime = 1_000_000;
  let id = 0;
  const recorder = createSecurityEventRecorder({
    notificationWriter: state.writer,
    now: () => currentTime,
    createId: () => `incident-${++id}`,
    logger: { error() {} },
  });
  const account = {
    id: 'admin-1',
    fullName: 'Admin',
    email: 'admin@example.test',
    role: 'ADMIN',
  };

  for (let index = 0; index < 4; index += 1) {
    await recorder.recordAdminLoginAttempt({ account, success: false });
  }
  assert.equal(state.adminNotifications.length, 0);

  await recorder.recordAdminLoginAttempt({ account, success: false });
  await recorder.recordAdminLoginAttempt({ account, success: false });
  assert.equal(state.adminNotifications.length, 1);
  assert.equal(state.adminNotifications[0].type, 'SECURITY');

  await recorder.recordAdminLoginAttempt({ account, success: true });
  for (let index = 0; index < 5; index += 1) {
    currentTime += 1000;
    await recorder.recordAdminLoginAttempt({ account, success: false });
  }
  assert.equal(state.adminNotifications.length, 2);
  assert.notEqual(
    state.adminNotifications[0].eventKey,
    state.adminNotifications[1].eventKey
  );
});

test('Admin login failures still trigger a security alert when AuditLog persistence fails', async () => {
  const state = createWriter({ auditCreated: false });
  const logged = [];
  const recorder = createSecurityEventRecorder({
    notificationWriter: state.writer,
    now: () => 2_000_000,
    createId: () => 'audit-failure-incident',
    logger: { error: (...args) => logged.push(args) },
  });
  const account = {
    id: 'admin-2',
    fullName: 'Admin',
    email: 'admin2@example.test',
    role: 'ADMIN',
  };

  for (let index = 0; index < 5; index += 1) {
    await recorder.recordAdminLoginAttempt({ account, success: false });
  }

  assert.equal(state.auditEvents.length, 5);
  assert.equal(state.adminNotifications.length, 1);
  assert.equal(logged.length, 5);
});

test('forbidden-access alerts are deduplicated within a ten-minute incident window', async () => {
  const state = createWriter();
  let currentTime = 3_000_000;
  let id = 0;
  const recorder = createSecurityEventRecorder({
    notificationWriter: state.writer,
    now: () => currentTime,
    createId: () => `forbidden-${++id}`,
    logger: { error() {} },
  });

  for (let index = 0; index < 6; index += 1) {
    await recorder.recordForbiddenAccessAttempt({
      method: 'GET',
      baseUrl: '/api/v1/admin',
      path: '/products',
      ip: '127.0.0.1',
      get: () => 'test-agent',
    }, null);
  }
  assert.equal(state.auditEvents.length, 6);
  assert.equal(state.adminNotifications.length, 1);

  recorder.recordAuthorizedAccessSuccess();
  for (let index = 0; index < 5; index += 1) {
    await recorder.recordForbiddenAccessAttempt({
      method: 'GET',
      baseUrl: '/api/v1/admin',
      path: '/products',
    }, null);
  }
  assert.equal(state.adminNotifications.length, 2);
  assert.notEqual(
    state.adminNotifications[0].eventKey,
    state.adminNotifications[1].eventKey
  );
});

test('critical function alerts trigger after three matching 5xx failures within five minutes', async () => {
  const state = createWriter();
  let currentTime = 4_000_000;
  let id = 0;
  const recorder = createSecurityEventRecorder({
    notificationWriter: state.writer,
    now: () => currentTime,
    createId: () => `system-${++id}`,
    logger: { error() {} },
  });
  const request = { originalUrl: '/api/v1/orders', method: 'POST' };

  await recorder.recordCriticalSystemFailure(request, { status: 422, code: 'INVALID_ORDER' });
  assert.equal(state.adminNotifications.length, 0);

  for (let index = 0; index < 3; index += 1) {
    await recorder.recordCriticalSystemFailure(request, { status: 500, code: 'DB_UNAVAILABLE' });
  }
  assert.equal(state.adminNotifications.length, 1);
  assert.equal(state.adminNotifications[0].type, 'SYSTEM');

  recorder.recordCriticalSystemSuccess(request);
  for (let index = 0; index < 3; index += 1) {
    await recorder.recordCriticalSystemFailure(request, { status: 500, code: 'DB_UNAVAILABLE' });
  }
  assert.equal(state.adminNotifications.length, 2);
  assert.notEqual(
    state.adminNotifications[0].eventKey,
    state.adminNotifications[1].eventKey
  );
});


test('security event logs constrain untrusted error names and codes', async () => {
  const logged = [];
  const dependencyError = Object.assign(new Error('private connection detail'), {
    name: 'DatabaseError\\npassword=secret',
    code: 'P1001\\nDATABASE_URL=postgres://user:secret@internal/db',
  });
  const recorder = createSecurityEventRecorder({
    notificationWriter: {
      async writeAuditLog() { throw dependencyError; },
      async createAdminNotification() { throw dependencyError; },
    },
    logger: { error: (...args) => logged.push(args) },
    now: () => 10_000,
    createId: () => 'incident-safe',
  });

  const account = { id: 'admin-safe', fullName: 'Admin', role: 'ADMIN' };
  for (let index = 0; index < 5; index += 1) {
    await recorder.recordAdminLoginAttempt({ account, success: false });
  }

  const metadataLogs = logged.filter(
    (entry) => entry[1] && typeof entry[1] === 'object'
  );
  assert.equal(metadataLogs.length, 6);
  assert.ok(metadataLogs.every((entry) => entry[1].errorName === 'Error'));
  assert.ok(metadataLogs.every((entry) => entry[1].errorCode === 'UNKNOWN'));
  assert.equal(JSON.stringify(logged).includes('secret'), false);
  assert.equal(JSON.stringify(logged).includes('private connection detail'), false);
});
