import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import test, { after } from 'node:test';
import { loadDevelopmentEnvironment } from '../src/config/development-environment.js';

loadDevelopmentEnvironment();
const [{ default: app }, { default: prisma }, { closeSessionPool, querySessionStore }] = await Promise.all([
  import('../src/app.js'), import('../src/config/prisma.js'), import('../src/config/session.js'),
]);
const suffix = randomUUID();
const origin = process.env.FRONTEND_URL || 'http://localhost:5173';
const ids = {};
let server;
let baseUrl;
let previousShipping;
let previousDailyCount;
let statisticDate;

async function makeSession(accountId) {
  const sid = randomUUID();
  const csrfToken = randomUUID();
  const expire = new Date(Date.now() + 3600000);
  const sess = { cookie: { originalMaxAge: 3600000, expires: expire.toISOString(), secure: false, httpOnly: true, path: '/', sameSite: 'lax' }, accountId, csrfToken };
  await querySessionStore('INSERT INTO public.user_sessions (sid, sess, expire) VALUES ($1, $2::json, $3)', [sid, JSON.stringify(sess), expire]);
  ids.session = sid;
  const signature = createHmac('sha256', process.env.SESSION_SECRET).update(sid).digest('base64').replace(/=+$/, '');
  return { cookie: 'nnkb.sid=' + encodeURIComponent('s:' + sid + '.' + signature), csrfToken };
}

async function send(session, body, key) {
  const response = await fetch(baseUrl + '/api/v1/orders', {
    method: 'POST',
    headers: { Origin: origin, Cookie: session.cookie, 'X-CSRF-Token': session.csrfToken, 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify(body),
  });
  const raw = await response.text();
  return { response, data: raw ? JSON.parse(raw) : null };
}

test('checkout creates an order once, checks price and deducts inventory', async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
  baseUrl = 'http://127.0.0.1:' + server.address().port;

  const customer = await prisma.account.create({ data: { fullName: 'Checkout test', email: 'checkout-' + suffix + '@example.test', passwordHash: 'unused', role: 'CUSTOMER', status: 'ACTIVE' }, select: { id: true } });
  ids.account = customer.id;
  const session = await makeSession(customer.id);
  const category = await prisma.category.create({ data: { name: 'Checkout ' + suffix, normalizedName: 'checkout-' + suffix, status: 'ACTIVE' }, select: { id: true } });
  ids.category = category.id;
  const team = await prisma.team.create({ data: { name: 'Checkout ' + suffix, normalizedName: 'checkout-team-' + suffix, status: 'ACTIVE' }, select: { id: true } });
  ids.team = team.id;
  const address = await prisma.address.create({ data: { customerId: customer.id, recipientName: 'Checkout', recipientPhone: '0912345678', province: 'Ha Noi', ward: 'Ward', detailAddress: 'Test address', isDefault: true }, select: { id: true } });
  ids.address = address.id;
  const product = await prisma.product.create({ data: { name: 'Checkout ' + suffix, categoryId: category.id, teamId: team.id, shirtType: 'HOME', price: 120000, status: 'ACTIVE', variants: { create: { size: 'M', stockQuantity: 5, status: 'ACTIVE' } } }, select: { id: true, variants: { select: { id: true } } } });
  ids.product = product.id;
  ids.variant = product.variants[0].id;

  previousShipping = await prisma.systemConfiguration.findUnique({ where: { configKey: 'shipping_fee' } });
  await prisma.systemConfiguration.upsert({ where: { configKey: 'shipping_fee' }, create: { configKey: 'shipping_fee', configValue: 30000 }, update: { configValue: 30000 } });
  statisticDate = new Date();
  statisticDate.setUTCHours(0, 0, 0, 0);
  previousDailyCount = await prisma.businessStatistic.findUnique({ where: { statisticDate_metricType_dimensionType_dimensionKey: { statisticDate, metricType: 'DAILY_ORDER_COUNT', dimensionType: 'ALL', dimensionKey: 'ALL' } } });
  const body = { addressId: address.id, items: [{ variantId: ids.variant, quantity: 2, expectedUnitPrice: 120000 }], coupon: null, expectedShippingFee: 30000 };
  const key = 'checkout-' + suffix;

  let result = await send(session, { ...body, items: [{ ...body.items[0], expectedUnitPrice: 100000 }] }, key);
  assert.equal(result.response.status, 422);
  assert.equal(await prisma.order.count({ where: { customerId: customer.id } }), 0);

  const concurrentCheckoutResults = await Promise.all([
    send(session, body, key),
    send(session, body, key),
  ]);
  assert.deepEqual(
    concurrentCheckoutResults.map(({ response }) => response.status).sort((a, b) => a - b),
    [200, 201]
  );
  const createdCheckout = concurrentCheckoutResults.find(({ response }) => response.status === 201);
  const replayedCheckout = concurrentCheckoutResults.find(({ response }) => response.status === 200);
  assert.equal(createdCheckout.data.data.order.totalAmount, '270000');
  ids.order = createdCheckout.data.data.order.id;
  assert.equal(replayedCheckout.data.data.order.id, ids.order);
  assert.equal(await prisma.order.count({ where: { customerId: customer.id } }), 1);
  assert.equal((await prisma.productVariant.findUnique({ where: { id: ids.variant } })).stockQuantity, 3);
  assert.equal(await prisma.inventoryAdjustment.count({ where: { orderId: ids.order, sourceType: 'ORDER_CREATED' } }), 1);
});

after(async () => {
  try {
    if (server) await new Promise((resolve) => { server.close(resolve); server.closeAllConnections?.(); });
    if (ids.session) await querySessionStore('DELETE FROM public.user_sessions WHERE sid = $1', [ids.session]);
    await prisma.$transaction(async (tx) => {
      if (ids.order) {
        await tx.inventoryAdjustment.deleteMany({ where: { orderId: ids.order } });
        await tx.notification.deleteMany({ where: { relatedEntityId: ids.order } });
        await tx.order.deleteMany({ where: { id: ids.order } });
      }
      if (ids.product) await tx.product.deleteMany({ where: { id: ids.product } });
      if (ids.address) await tx.address.deleteMany({ where: { id: ids.address } });
      if (ids.category) await tx.category.deleteMany({ where: { id: ids.category } });
      if (ids.team) await tx.team.deleteMany({ where: { id: ids.team } });
      if (ids.account) await tx.account.deleteMany({ where: { id: ids.account } });
      if (previousDailyCount) await tx.businessStatistic.update({ where: { id: previousDailyCount.id }, data: { metricValue: previousDailyCount.metricValue } });
      else if (statisticDate) await tx.businessStatistic.deleteMany({ where: { statisticDate, metricType: 'DAILY_ORDER_COUNT', dimensionType: 'ALL', dimensionKey: 'ALL' } });
      if (previousShipping) await tx.systemConfiguration.update({ where: { configKey: 'shipping_fee' }, data: { configValue: previousShipping.configValue, description: previousShipping.description } });
      else await tx.systemConfiguration.deleteMany({ where: { configKey: 'shipping_fee' } });
    });
  } finally {
    await closeSessionPool();
    await prisma.$disconnect();
  }
});
