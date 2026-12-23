import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { createHmac, randomUUID } from 'node:crypto';
import test, { after } from 'node:test';
import { loadDevelopmentEnvironment } from '../src/config/development-environment.js';

loadDevelopmentEnvironment();
const [{ default: app }, { default: prisma }, { closeSessionPool, querySessionStore }] = await Promise.all([
  import('../src/app.js'),
  import('../src/config/prisma.js'),
  import('../src/config/session.js'),
]);
const suffix = randomUUID();
const origin = process.env.FRONTEND_URL || 'http://localhost:5173';
const ids = { sessions: [] };
let server;
let baseUrl;

async function makeSession(accountId) {
  const sid = randomUUID();
  const csrfToken = randomUUID();
  const expire = new Date(Date.now() + 3600000);
  const sess = {
    cookie: {
      originalMaxAge: 3600000,
      expires: expire.toISOString(),
      secure: false,
      httpOnly: true,
      path: '/',
      sameSite: 'lax',
    },
    accountId,
    csrfToken,
  };
  await querySessionStore(
    'INSERT INTO public.user_sessions (sid, sess, expire) VALUES ($1, $2::json, $3)',
    [sid, JSON.stringify(sess), expire]
  );
  ids.sessions.push(sid);
  const signature = createHmac('sha256', process.env.SESSION_SECRET)
    .update(sid)
    .digest('base64')
    .replace(/=+$/, '');
  return {
    cookie: 'nnkb.sid=' + encodeURIComponent('s:' + sid + '.' + signature),
    csrfToken,
  };
}

async function request(session, path, { method = 'GET', body } = {}) {
  const headers = { Origin: origin };
  if (session) headers.Cookie = session.cookie;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET') headers['X-CSRF-Token'] = session?.csrfToken ?? '';
  const response = await fetch(baseUrl + path, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const raw = await response.text();
  return { response, data: raw ? JSON.parse(raw) : null };
}

test('Admin customer management enforces role, search, ownership, order history and account status lifecycle', async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = 'http://127.0.0.1:' + server.address().port;

  const admin = await prisma.account.create({
    data: {
      fullName: 'Admin customer test',
      email: 'admin-customer-' + suffix + '@example.test',
      passwordHash: await bcrypt.hash('AdminPassword123', 4),
      role: 'ADMIN',
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.admin = admin.id;

  const customer = await prisma.account.create({
    data: {
      fullName: 'Customer management test',
      email: 'managed-customer-' + suffix + '@example.test',
      phone: '0912345678',
      passwordHash: await bcrypt.hash('CustomerPassword123', 4),
      role: 'CUSTOMER',
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.customer = customer.id;

  const adminSession = await makeSession(admin.id);
  const customerSession = await makeSession(customer.id);
  const customerSecondSession = await makeSession(customer.id);

  let result = await request(null, '/api/v1/admin/customers');
  assert.equal(result.response.status, 401);

  result = await request(customerSession, '/api/v1/admin/customers');
  assert.equal(result.response.status, 403);

  result = await request(adminSession, '/api/v1/admin/customers?keyword=' + encodeURIComponent('managed-customer-' + suffix));
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.items.length, 1);
  assert.equal(result.data.data.items[0].id, customer.id);
  assert.equal(result.data.data.items[0].orderCount, 0);

  result = await request(adminSession, '/api/v1/admin/customers/' + customer.id);
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.customer.email, 'managed-customer-' + suffix + '@example.test');
  assert.equal('passwordHash' in result.data.data.customer, false);

  const order = await prisma.order.create({
    data: {
      customerId: customer.id,
      status: 'DELIVERED',
      paymentMethod: 'COD',
      paymentStatus: 'PAID',
      subtotal: 125000n,
      discountAmount: 5000n,
      shippingFee: 15000n,
      totalAmount: 135000n,
      recipientNameSnapshot: 'Managed Recipient',
      recipientPhoneSnapshot: '0912345678',
      provinceSnapshot: 'Ha Noi',
      wardSnapshot: 'Ward 1',
      detailAddressSnapshot: 'Test address',
      idempotencyKey: 'admin-customer-' + suffix,
      requestHash: 'b'.repeat(64),
    },
    select: { id: true },
  });
  ids.order = order.id;

  result = await request(adminSession, '/api/v1/admin/customers/' + customer.id + '/orders');
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.items.length, 1);
  assert.equal(result.data.data.items[0].totalAmount, '135000');
  assert.equal(result.data.data.items[0].itemCount, 0);

  result = await request(adminSession, '/api/v1/admin/customers/' + customer.id + '/status', {
    method: 'PATCH',
    body: { status: 'LOCKED' },
  });
  assert.equal(result.response.status, 422);

  result = await request(adminSession, '/api/v1/admin/customers/' + customer.id + '/status', {
    method: 'PATCH',
    body: { status: 'LOCKED', reason: 'Suspicious account activity' },
  });
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.customer.status, 'LOCKED');
  assert.equal(result.data.data.customer.changed, true);

  const revokedSessions = await querySessionStore(
    'SELECT sid FROM public.user_sessions WHERE sess->>\'accountId\' = $1',
    [customer.id]
  );
  assert.equal(revokedSessions.rowCount, 0);

  result = await request(adminSession, '/api/v1/admin/customers/' + customer.id + '/status', {
    method: 'PATCH',
    body: { status: 'LOCKED', reason: 'Repeated request' },
  });
  assert.equal(result.response.status, 200);
  assert.equal(result.data.data.customer.changed, false);

  result = await request(adminSession, '/api/v1/admin/customers/' + customer.id + '/status', {
    method: 'PATCH',
    body: { status: 'ACTIVE' },
  });
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.customer.status, 'ACTIVE');

  const notifications = await prisma.notification.findMany({
    where: { recipientAccountId: customer.id },
    orderBy: { createdAt: 'asc' },
    select: { type: true },
  });
  assert.deepEqual(notifications.map((item) => item.type), ['ACCOUNT_LOCKED', 'ACCOUNT_UNLOCKED']);

  const auditLogs = await prisma.auditLog.findMany({
    where: { entityType: 'CUSTOMER', entityId: customer.id },
    orderBy: { createdAt: 'asc' },
    select: { action: true, reason: true },
  });
  assert.deepEqual(auditLogs.map((item) => item.action), [
    'ADMIN_CUSTOMER_LOCKED',
    'ADMIN_CUSTOMER_UNLOCKED',
  ]);
  assert.equal(auditLogs[0].reason, 'Suspicious account activity');
});

after(async () => {
  try {
    if (server) {
      await new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections?.();
      });
    }
    if (ids.sessions.length) {
      await querySessionStore(
        'DELETE FROM public.user_sessions WHERE sid = ANY($1::text[])',
        [ids.sessions]
      );
    }
    if (ids.customer) await prisma.account.deleteMany({ where: { id: ids.customer } });
    if (ids.admin) await prisma.account.deleteMany({ where: { id: ids.admin } });
  } finally {
    await closeSessionPool();
    await prisma.$disconnect();
  }
});
