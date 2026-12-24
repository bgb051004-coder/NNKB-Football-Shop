import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { recordAdminLoginAttempt } from '../src/modules/notifications/security-events.service.js';
import { startHttpE2E } from './support/http-e2e.js';

const e2e = await startHttpE2E('admin-security');
after(() => e2e.close());
const history = '/api/v1/admin/security/login-history';
const sessions = '/api/v1/admin/sessions';

test('only Admin can read login history and sessions', async () => {
  const customerSession = await e2e.createSession((await e2e.createAccount()).id);
  for (const path of [history, sessions]) {
    assert.equal((await e2e.request(null, path)).status, 401);
    assert.equal((await e2e.request(customerSession, path)).status, 403);
  }
  assert.equal((await e2e.request(customerSession, `${sessions}/abcdefgh`, { method: 'DELETE' })).status, 403);
});

test('login history is paginated and can be filtered by result', async () => {
  const admin = await e2e.createAccount('ADMIN');
  const session = await e2e.createSession(admin.id);
  const account = { ...(await e2e.prisma.account.findUnique({ where: { id: admin.id }, select: { fullName: true, email: true } })), id: admin.id, role: 'ADMIN' };
  const request = { ip: '203.0.113.7', get: () => 'E2E browser' };
  await recordAdminLoginAttempt({ account, success: false, request });
  await recordAdminLoginAttempt({ account, success: true, request });

  const all = await e2e.request(session, `${history}?limit=50`);
  assert.equal(all.status, 200, JSON.stringify(all.body));
  const mine = all.body.data.items.filter((item) => item.accountId === admin.id);
  assert.deepEqual(mine.map((item) => item.result), ['SUCCESS', 'FAILURE']);
  assert.equal(mine[0].email, account.email);
  assert.equal(mine[0].ip, '203.0.113.7');
  assert.equal(mine[0].userAgent, 'E2E browser');

  const failures = (await e2e.request(session, `${history}?result=FAILURE&limit=1`)).body.data;
  assert.equal(failures.items.length, 1);
  assert.equal(failures.items[0].result, 'FAILURE');
  assert.equal(failures.pagination.limit, 1);
  assert.equal((await e2e.request(session, `${history}?result=OTHER`)).status, 400);
});

test('sessions show a short ID only and can be revoked except the current one', async () => {
  const admin = await e2e.createAccount('ADMIN');
  const session = await e2e.createSession(admin.id);
  const customer = await e2e.createAccount();
  const customerSession = await e2e.createSession(customer.id);
  const expired = await e2e.createSession(customer.id, { expiresInMs: -60000 });
  const shortId = (item) => item.sid.slice(-8);

  const listed = await e2e.request(session, `${sessions}?limit=50`);
  assert.equal(listed.status, 200, JSON.stringify(listed.body));
  assert.equal(listed.body.data.items[0].id, shortId(session));
  assert.equal(listed.body.data.items[0].isCurrent, true);
  assert.ok(listed.body.data.items.every((item) => item.id.length === 8));
  const raw = JSON.stringify(listed.body);
  for (const secret of [session.sid, customerSession.sid, customerSession.csrfToken]) {
    assert.equal(raw.includes(secret), false);
  }
  const customers = (await e2e.request(session, `${sessions}?role=CUSTOMER&limit=50`)).body.data.items;
  assert.ok(customers.every((item) => item.role === 'CUSTOMER'));
  const target = customers.find((item) => item.accountId === customer.id);
  assert.equal(target.id, shortId(customerSession));
  assert.ok(Math.abs(Date.parse(target.expiresAt) - Date.now() - 3600000) < 60000);
  assert.equal(customers.some((item) => item.id === shortId(expired)), false);

  const revoke = (id, options) => e2e.request(session, `${sessions}/${id}`, { method: 'DELETE', ...options });
  assert.equal((await revoke(target.id, { csrf: false })).status, 403);
  assert.equal((await revoke('too-long-id')).status, 400);
  assert.equal((await revoke(shortId(session))).body.error.code, 'CURRENT_SESSION');
  assert.equal((await revoke(shortId(expired))).status, 404);

  const twin = await e2e.createSession(customer.id, { sid: `twin-${customerSession.sid}` });
  assert.equal((await revoke(target.id)).body.error.code, 'SESSION_ID_AMBIGUOUS');
  await e2e.deleteSession(twin);

  assert.equal((await e2e.request(customerSession, '/api/v1/customers/me')).status, 200);
  assert.equal((await revoke(target.id)).status, 204);
  assert.equal((await e2e.request(customerSession, '/api/v1/customers/me')).status, 401);
  assert.equal((await revoke(target.id)).status, 404);
  assert.equal((await e2e.request(session, sessions)).status, 200);

  const [audit] = await e2e.prisma.auditLog.findMany({ where: { actorAccountId: admin.id, action: 'ADMIN_SESSION_REVOKED' } });
  assert.equal(audit.metadata.sessionId, target.id);
  assert.equal(audit.metadata.accountId, customer.id);
  assert.equal(JSON.stringify(audit).includes(customerSession.sid), false);
});
