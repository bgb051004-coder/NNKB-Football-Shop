import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { createHmac, randomUUID } from 'node:crypto';
import test, { after } from 'node:test';
import { loadDevelopmentEnvironment } from '../src/config/development-environment.js';

loadDevelopmentEnvironment();
const [{ default: app }, { default: prisma }, { closeSessionPool, querySessionStore }] = await Promise.all([
  import('../src/app.js'), import('../src/config/prisma.js'), import('../src/config/session.js'),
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
  const sess = { cookie: { originalMaxAge: 3600000, expires: expire.toISOString(), secure: false, httpOnly: true, path: '/', sameSite: 'lax' }, accountId, csrfToken };
  await querySessionStore('INSERT INTO public.user_sessions (sid, sess, expire) VALUES ($1, $2::json, $3)', [sid, JSON.stringify(sess), expire]);
  ids.sessions.push(sid);
  const signature = createHmac('sha256', process.env.SESSION_SECRET).update(sid).digest('base64').replace(/=+$/, '');
  return { cookie: 'nnkb.sid=' + encodeURIComponent('s:' + sid + '.' + signature), csrfToken };
}

async function request(session, path, { method = 'GET', body } = {}) {
  const headers = { Origin: origin };
  if (session) headers.Cookie = session.cookie;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET') headers['X-CSRF-Token'] = session?.csrfToken ?? '';
  const response = await fetch(baseUrl + path, { method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  const raw = await response.text();
  return { response, data: raw ? JSON.parse(raw) : null };
}

test('customer profile and address APIs enforce ownership, default rules and address limit', async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
  baseUrl = 'http://127.0.0.1:' + server.address().port;

  const account = await prisma.account.create({ data: { fullName: 'Profile test', email: 'profile-' + suffix + '@example.test', passwordHash: await bcrypt.hash('CorrectPassword123', 4), role: 'CUSTOMER', status: 'ACTIVE' }, select: { id: true } });
  ids.account = account.id;
  const other = await prisma.account.create({ data: { fullName: 'Other customer', email: 'profile-other-' + suffix + '@example.test', passwordHash: 'unused', role: 'CUSTOMER', status: 'ACTIVE' }, select: { id: true } });
  ids.other = other.id;
  const session = await makeSession(account.id);
  const otherSession = await makeSession(other.id);

  let result = await request(null, '/api/v1/customers/me');
  assert.equal(result.response.status, 401);

  result = await request(session, '/api/v1/customers/me');
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.customer.email, 'profile-' + suffix + '@example.test');
  assert.equal('passwordHash' in result.data.data.customer, false);

  result = await request(session, '/api/v1/customers/me', { method: 'PATCH', body: { fullName: 'Updated Customer', phone: '0912345678' } });
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.customer.fullName, 'Updated Customer');
  assert.equal(result.data.data.customer.phone, '0912345678');

  const addressBody = { recipientName: 'Recipient', recipientPhone: '0912345678', province: 'Ha Noi', ward: 'Ward 1', detailAddress: 'No. 1 Test Street' };
  result = await request(session, '/api/v1/customers/me/addresses', { method: 'POST', body: addressBody });
  assert.equal(result.response.status, 201, JSON.stringify(result.data));
  assert.equal(result.data.data.address.isDefault, true);
  const firstAddressId = result.data.data.address.id;

  result = await request(session, '/api/v1/customers/me/addresses', { method: 'POST', body: { ...addressBody, ward: 'Ward 2' } });
  assert.equal(result.response.status, 201, JSON.stringify(result.data));
  assert.equal(result.data.data.address.isDefault, false);
  const secondAddressId = result.data.data.address.id;

  result = await request(session, '/api/v1/customers/me/addresses/' + secondAddressId, { method: 'PATCH', body: { isDefault: true } });
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.address.isDefault, true);

  result = await request(otherSession, '/api/v1/customers/me/addresses/' + firstAddressId, { method: 'PATCH', body: { ward: 'Tampered' } });
  assert.equal(result.response.status, 404);

  result = await request(session, '/api/v1/customers/me/addresses/' + secondAddressId, { method: 'DELETE' });
  assert.equal(result.response.status, 204);
  const remaining = await prisma.address.findUnique({ where: { id: firstAddressId } });
  assert.equal(remaining.isDefault, true);

  for (let i = 0; i < 4; i += 1) {
    result = await request(session, '/api/v1/customers/me/addresses', { method: 'POST', body: { ...addressBody, ward: 'Ward ' + (i + 3) } });
    assert.equal(result.response.status, 201, JSON.stringify(result.data));
  }
  result = await request(session, '/api/v1/customers/me/addresses', { method: 'POST', body: { ...addressBody, ward: 'Ward 99' } });
  assert.equal(result.response.status, 409);
  assert.equal(result.data.error.code, 'ADDRESS_LIMIT_REACHED');

  result = await request(session, '/api/v1/customers/me/addresses');
  assert.equal(result.response.status, 200);
  assert.equal(result.data.data.addresses.length, 5);
  assert.equal(result.data.data.addresses.filter((item) => item.isDefault).length, 1);

  const activeOrder = await prisma.order.create({
    data: {
      customerId: account.id,
      sourceAddressId: firstAddressId,
      status: 'PENDING_CONFIRMATION',
      paymentMethod: 'COD',
      paymentStatus: 'UNPAID',
      subtotal: 10000n,
      discountAmount: 0n,
      shippingFee: 0n,
      totalAmount: 10000n,
      recipientNameSnapshot: 'Recipient',
      recipientPhoneSnapshot: '0912345678',
      provinceSnapshot: 'Ha Noi',
      wardSnapshot: 'Ward 1',
      detailAddressSnapshot: 'No. 1 Test Street',
      idempotencyKey: 'delete-account-' + suffix,
      requestHash: 'a'.repeat(64),
    },
    select: { id: true },
  });

  result = await request(session, '/api/v1/customers/me', {
    method: 'DELETE',
    body: { currentPassword: 'CorrectPassword123' },
  });
  assert.equal(result.response.status, 409, JSON.stringify(result.data));
  assert.equal(result.data.error.code, 'CUSTOMER_HAS_ACTIVE_ORDERS');
  assert.ok(await prisma.account.findUnique({ where: { id: account.id } }));

  await prisma.order.delete({ where: { id: activeOrder.id } });

  result = await request(session, '/api/v1/customers/me', {
    method: 'DELETE',
    body: { currentPassword: 'WrongPassword123' },
  });
  assert.equal(result.response.status, 401, JSON.stringify(result.data));
  assert.equal(result.data.error.code, 'CURRENT_PASSWORD_INVALID');

  result = await request(session, '/api/v1/customers/me', {
    method: 'DELETE',
    body: { currentPassword: 'CorrectPassword123' },
  });
  assert.equal(result.response.status, 204, JSON.stringify(result.data));
  assert.equal(await prisma.account.findUnique({ where: { id: account.id } }), null);

  const remainingSessions = await querySessionStore(
    'SELECT sid FROM public.user_sessions WHERE sess->>\'accountId\' = $1',
    [account.id]
  );
  assert.equal(remainingSessions.rowCount, 0);
});

after(async () => {
  try {
    if (server) await new Promise((resolve) => { server.close(resolve); server.closeAllConnections?.(); });
    if (ids.sessions.length) await querySessionStore('DELETE FROM public.user_sessions WHERE sid = ANY($1::text[])', [ids.sessions]);
    if (ids.account) await prisma.account.deleteMany({ where: { id: ids.account } });
    if (ids.other) await prisma.account.deleteMany({ where: { id: ids.other } });
  } finally {
    await closeSessionPool();
    await prisma.$disconnect();
  }
});
