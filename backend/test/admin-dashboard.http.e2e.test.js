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
const from = new Date('2099-01-01T00:00:00.000Z');
const to = new Date('2099-01-02T00:00:00.000Z');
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

async function request(session, path) {
  const headers = { Origin: origin };
  if (session) headers.Cookie = session.cookie;
  const response = await fetch(baseUrl + path, { headers });
  const raw = await response.text();
  return { response, data: raw ? JSON.parse(raw) : null };
}

test('Admin dashboard exposes period statistics, delivered top products, inventory and order status summary', async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = 'http://127.0.0.1:' + server.address().port;

  const admin = await prisma.account.create({
    data: {
      fullName: 'Admin dashboard test',
      email: 'admin-dashboard-' + suffix + '@example.test',
      passwordHash: await bcrypt.hash('AdminPassword123', 4),
      role: 'ADMIN',
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.admin = admin.id;

  const customer = await prisma.account.create({
    data: {
      fullName: 'Dashboard customer test',
      email: 'dashboard-customer-' + suffix + '@example.test',
      passwordHash: await bcrypt.hash('CustomerPassword123', 4),
      role: 'CUSTOMER',
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.customer = customer.id;

  const adminSession = await makeSession(admin.id);
  const customerSession = await makeSession(customer.id);

  await prisma.order.create({
    data: {
      customerId: customer.id,
      status: 'DELIVERED',
      paymentMethod: 'COD',
      paymentStatus: 'PAID',
      subtotal: 1500000n,
      discountAmount: 0n,
      shippingFee: 0n,
      totalAmount: 1500000n,
      recipientNameSnapshot: 'Dashboard Recipient',
      recipientPhoneSnapshot: '0912345678',
      provinceSnapshot: 'Ha Noi',
      wardSnapshot: 'Ward 1',
      detailAddressSnapshot: 'Dashboard test address',
      idempotencyKey: 'admin-dashboard-' + suffix,
      requestHash: 'c'.repeat(64),
    },
  });

  await prisma.businessStatistic.createMany({
    data: [
      {
        statisticDate: from,
        metricType: 'DAILY_REVENUE',
        dimensionType: 'ALL',
        dimensionKey: 'ALL',
        dimensionLabelSnapshot: 'All',
        metricValue: 1500000n,
      },
      {
        statisticDate: to,
        metricType: 'DAILY_REVENUE',
        dimensionType: 'ALL',
        dimensionKey: 'ALL',
        dimensionLabelSnapshot: 'All',
        metricValue: 500000n,
      },
      {
        statisticDate: from,
        metricType: 'DAILY_ORDER_COUNT',
        dimensionType: 'ALL',
        dimensionKey: 'ALL',
        dimensionLabelSnapshot: 'All',
        metricValue: 3n,
      },
      {
        statisticDate: to,
        metricType: 'DAILY_ORDER_COUNT',
        dimensionType: 'ALL',
        dimensionKey: 'ALL',
        dimensionLabelSnapshot: 'All',
        metricValue: 1n,
      },
      {
        statisticDate: from,
        metricType: 'DAILY_PRODUCT_SALES',
        dimensionType: 'PRODUCT',
        dimensionKey: 'fixture-' + suffix,
        dimensionLabelSnapshot: 'Dashboard Test Shirt',
        metricValue: 8n,
      },
      {
        statisticDate: to,
        metricType: 'DAILY_PRODUCT_SALES',
        dimensionType: 'PRODUCT',
        dimensionKey: 'fixture-' + suffix,
        dimensionLabelSnapshot: 'Dashboard Test Shirt',
        metricValue: 2n,
      },
    ],
  });

  let result = await request(null, '/api/v1/admin/dashboard');
  assert.equal(result.response.status, 401);

  result = await request(customerSession, '/api/v1/admin/dashboard');
  assert.equal(result.response.status, 403);

  result = await request(
    adminSession,
    '/api/v1/admin/dashboard?period=day&from=2099-01-01&to=2099-01-02'
  );
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  const dashboard = result.data.data.dashboard;
  assert.deepEqual(dashboard.trends, [
    { bucket: '2099-01-01', revenue: '1500000', orderCount: 3 },
    { bucket: '2099-01-02', revenue: '500000', orderCount: 1 },
  ]);
  assert.equal(dashboard.topProducts[0].productName, 'Dashboard Test Shirt');
  assert.equal(dashboard.topProducts[0].quantitySold, 10);
  assert.equal(dashboard.orderStatusCounts.DELIVERED >= 1, true);
  assert.equal(Number.isInteger(dashboard.inventory.lowStockThreshold), true);
  assert.equal(dashboard.period.from, '2099-01-01');
  assert.equal(dashboard.period.to, '2099-01-02');

  result = await request(
    adminSession,
    '/api/v1/admin/dashboard?period=month&from=2099-01-15&to=2099-03-10'
  );
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.deepEqual(result.data.data.dashboard.trends.map((item) => item.bucket), [
    '2099-01', '2099-02', '2099-03',
  ]);

  result = await request(
    adminSession,
    '/api/v1/admin/dashboard?period=day&from=2099-02-31&to=2099-03-01'
  );
  assert.equal(result.response.status, 422);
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
    await prisma.businessStatistic.deleteMany({
      where: { statisticDate: { gte: from, lte: to } },
    });
  } finally {
    await closeSessionPool();
    await prisma.$disconnect();
  }
});
