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
  const lockedAccount = await prisma.account.create({
    data: {
      fullName: 'Locked deletion test',
      email: 'profile-locked-' + suffix + '@example.test',
      passwordHash: await bcrypt.hash('CorrectPassword123', 4),
      role: 'CUSTOMER',
      status: 'LOCKED',
    },
    select: { id: true },
  });
  ids.lockedAccount = lockedAccount.id;
  const session = await makeSession(account.id);
  const secondarySession = await makeSession(account.id);
  const otherSession = await makeSession(other.id);
  const lockedSession = await makeSession(lockedAccount.id);

  let result = await request(lockedSession, '/api/v1/customers/me', {
    method: 'DELETE',
    body: { currentPassword: 'CorrectPassword123' },
  });
  assert.equal(result.response.status, 401);
  assert.ok(await prisma.account.findUnique({ where: { id: lockedAccount.id } }));
  const lockedSessions = await querySessionStore(
    "SELECT sid FROM public.user_sessions WHERE sess->>'accountId' = $1",
    [lockedAccount.id]
  );
  assert.equal(lockedSessions.rowCount, 0);

  result = await request(null, '/api/v1/customers/me');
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

  const admin = await prisma.account.findUnique({
    where: { email: 'admin@nnkb.test' },
    select: { id: true },
  });
  assert.ok(admin, 'Development Admin fixture must exist.');

  const category = await prisma.category.create({
    data: { name: 'Delete Category ' + suffix, normalizedName: 'delete-category-' + suffix, status: 'ACTIVE' },
    select: { id: true },
  });
  ids.category = category.id;
  const team = await prisma.team.create({
    data: { name: 'Delete Team ' + suffix, normalizedName: 'delete-team-' + suffix, status: 'ACTIVE' },
    select: { id: true },
  });
  ids.team = team.id;
  const product = await prisma.product.create({
    data: {
      name: 'Delete Product ' + suffix,
      categoryId: category.id,
      teamId: team.id,
      shirtType: 'HOME',
      price: 100000,
      status: 'ACTIVE',
      variants: { create: { size: 'M', stockQuantity: 0 } },
    },
    include: { variants: true },
  });
  ids.product = product.id;
  const variantId = product.variants[0].id;

  const historicalOrder = await prisma.order.create({
    data: {
      customerId: account.id,
      sourceAddressId: firstAddressId,
      status: 'DELIVERED',
      paymentMethod: 'COD',
      paymentStatus: 'PAID',
      subtotal: 100000n,
      discountAmount: 0n,
      shippingFee: 0n,
      totalAmount: 100000n,
      recipientNameSnapshot: 'Recipient',
      recipientPhoneSnapshot: '0912345678',
      provinceSnapshot: 'Ha Noi',
      wardSnapshot: 'Ward 1',
      detailAddressSnapshot: 'No. 1 Test Street',
      idempotencyKey: 'historical-delete-' + suffix,
      requestHash: 'b'.repeat(64),
      orderItems: {
        create: [{
          productId: product.id,
          variantId,
          productCodeSnapshot: product.productCode,
          productNameSnapshot: product.name,
          shirtTypeSnapshot: product.shirtType,
          sizeSnapshot: 'M',
          unitPrice: 100000,
          quantity: 1,
          lineTotal: 100000n,
        }],
      },
      statusHistories: {
        create: [{
          oldStatus: 'SHIPPING',
          newStatus: 'DELIVERED',
          changedByNameSnapshot: 'System',
        }],
      },
      deliveryFailures: {
        create: [{
          adminId: admin.id,
          reason: 'Historical delivery attempt failed before completion.',
          attemptedAt: new Date(),
        }],
      },
      codPayment: {
        create: {
          amount: 100000n,
          confirmedByAdminId: admin.id,
          paidAt: new Date(),
        },
      },
    },
    select: { id: true },
  });
  ids.historicalOrder = historicalOrder.id;

  const cart = await prisma.cart.create({
    data: { customerId: account.id, items: { create: { variantId, quantity: 1 } } },
    select: { id: true },
  });
  ids.cart = cart.id;
  await prisma.cartSyncRequest.create({
    data: {
      customerId: account.id,
      idempotencyKey: 'cart-sync-delete-' + suffix,
      requestHash: 'c'.repeat(64),
      responseSnapshot: { items: [{ variantId, quantity: 1 }] },
    },
  });
  await prisma.notification.create({
    data: {
      recipientAccountId: account.id,
      recipientRole: 'CUSTOMER',
      type: 'ORDER',
      title: 'Deletion test notification',
      content: 'This notification must be removed with the Customer.',
      eventKey: 'SELF_DELETE_TEST_' + suffix,
    },
  });
  const statistic = await prisma.businessStatistic.create({
    data: {
      statisticDate: new Date('2099-12-31T00:00:00.000Z'),
      metricType: 'DAILY_REVENUE',
      dimensionType: 'ALL',
      dimensionKey: 'ALL',
      dimensionLabelSnapshot: 'All customers',
      metricValue: 100000n,
    },
    select: { id: true },
  });
  ids.statistic = statistic.id;

  const blocker = await prisma.systemConfiguration.create({
    data: {
      configKey: 'test-delete-blocker-' + suffix,
      configValue: { enabled: true },
      updatedByAdminId: account.id,
    },
    select: { id: true },
  });
  ids.blocker = blocker.id;

  result = await request(session, '/api/v1/customers/me', {
    method: 'DELETE',
    body: { currentPassword: 'CorrectPassword123' },
  });
  assert.equal(result.response.status, 500, JSON.stringify(result.data));
  assert.ok(await prisma.account.findUnique({ where: { id: account.id } }));
  assert.equal(await prisma.address.count({ where: { customerId: account.id } }), 5);
  assert.equal(await prisma.order.count({ where: { customerId: account.id } }), 1);
  assert.equal(await prisma.orderItem.count({ where: { order: { customerId: account.id } } }), 1);
  assert.ok(await prisma.cart.findUnique({ where: { customerId: account.id } }));
  assert.equal(await prisma.cartSyncRequest.count({ where: { customerId: account.id } }), 1);
  const sessionsAfterRollback = await querySessionStore(
    "SELECT sid FROM public.user_sessions WHERE sess->>'accountId' = $1",
    [account.id]
  );
  assert.equal(sessionsAfterRollback.rowCount, 2);

  await prisma.systemConfiguration.delete({ where: { id: blocker.id } });
  ids.blocker = null;

  const auditCountBeforeDelete = await prisma.auditLog.count();
  const adminNotificationCountBeforeDelete = await prisma.notification.count({
    where: { recipientRole: 'ADMIN' },
  });

  result = await request(session, '/api/v1/customers/me', {
    method: 'DELETE',
    body: { currentPassword: 'CorrectPassword123' },
  });
  assert.equal(result.response.status, 204, JSON.stringify(result.data));
  assert.equal(await prisma.account.findUnique({ where: { id: account.id } }), null);
  assert.equal(await prisma.address.count({ where: { customerId: account.id } }), 0);
  assert.equal(await prisma.cart.count({ where: { customerId: account.id } }), 0);
  assert.equal(await prisma.cartSyncRequest.count({ where: { customerId: account.id } }), 0);
  assert.equal(await prisma.order.count({ where: { customerId: account.id } }), 0);
  assert.equal(await prisma.orderItem.count({ where: { orderId: historicalOrder.id } }), 0);
  assert.equal(await prisma.orderStatusHistory.count({ where: { orderId: historicalOrder.id } }), 0);
  assert.equal(await prisma.codPayment.count({ where: { orderId: historicalOrder.id } }), 0);
  assert.equal(await prisma.deliveryFailure.count({ where: { orderId: historicalOrder.id } }), 0);
  assert.equal(await prisma.notification.count({ where: { recipientAccountId: account.id } }), 0);
  assert.equal(await prisma.auditLog.count(), auditCountBeforeDelete);
  assert.equal(await prisma.notification.count({ where: { recipientRole: 'ADMIN' } }), adminNotificationCountBeforeDelete);
  assert.ok(await prisma.businessStatistic.findUnique({ where: { id: statistic.id } }));

  const remainingSessions = await querySessionStore(
    'SELECT sid FROM public.user_sessions WHERE sess->>\'accountId\' = $1',
    [account.id]
  );
  assert.equal(remainingSessions.rowCount, 0);
  const secondarySessionResult = await request(secondarySession, '/api/v1/customers/me');
  assert.equal(secondarySessionResult.response.status, 401);

  result = await request(session, '/api/v1/customers/me');
  assert.equal(result.response.status, 401);

  const guestSession = await makeSession(null);
  result = await request(guestSession, '/api/v1/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Re-registered Customer',
      email: 'profile-' + suffix + '@example.test',
      password: 'NewPassword123',
    },
  });
  assert.equal(result.response.status, 201, JSON.stringify(result.data));
  ids.reRegisteredAccount = result.data?.data?.account?.id;
  assert.ok(ids.reRegisteredAccount, 'Re-registration should return the new Customer account.');
  assert.equal(result.data.data.account.email, 'profile-' + suffix + '@example.test');
  assert.equal(result.data.data.account.role, 'CUSTOMER');
  assert.notEqual(ids.reRegisteredAccount, account.id);
});

after(async () => {
  try {
    if (server) await new Promise((resolve) => { server.close(resolve); server.closeAllConnections?.(); });
    if (ids.sessions.length) await querySessionStore('DELETE FROM public.user_sessions WHERE sid = ANY($1::text[])', [ids.sessions]);
    if (ids.blocker) await prisma.systemConfiguration.deleteMany({ where: { id: ids.blocker } });
    if (ids.reRegisteredAccount) await prisma.account.deleteMany({ where: { id: ids.reRegisteredAccount } });
    if (ids.account) await prisma.account.deleteMany({ where: { id: ids.account } });
    if (ids.other) await prisma.account.deleteMany({ where: { id: ids.other } });
    if (ids.lockedAccount) await prisma.account.deleteMany({ where: { id: ids.lockedAccount } });
    if (ids.product) await prisma.product.deleteMany({ where: { id: ids.product } });
    if (ids.category) await prisma.category.deleteMany({ where: { id: ids.category } });
    if (ids.team) await prisma.team.deleteMany({ where: { id: ids.team } });
    if (ids.statistic) await prisma.businessStatistic.deleteMany({ where: { id: ids.statistic } });
  } finally {
    await closeSessionPool();
    await prisma.$disconnect();
  }
});
