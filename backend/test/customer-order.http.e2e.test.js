import assert from 'node:assert/strict';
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
const ids = {};
const sessions = [];
let server;
let baseUrl;

async function createSession(accountId) {
  const sid = randomUUID();
  const csrfToken = randomUUID();
  const expiresAt = new Date(Date.now() + 3600000);
  const sessionData = {
    cookie: {
      originalMaxAge: 3600000,
      expires: expiresAt.toISOString(),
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
    [sid, JSON.stringify(sessionData), expiresAt]
  );
  sessions.push(sid);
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
  if (method !== 'GET') {
    headers['X-CSRF-Token'] = session?.csrfToken ?? '';
  }
  const response = await fetch(baseUrl + path, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const raw = await response.text();
  return { response, data: raw ? JSON.parse(raw) : null };
}

test('customer order APIs enforce ownership and cancel pending orders atomically', async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = 'http://127.0.0.1:' + server.address().port;

  const customer = await prisma.account.create({
    data: {
      fullName: 'Customer order test',
      email: 'customer-order-' + suffix + '@example.test',
      passwordHash: 'unused',
      role: 'CUSTOMER',
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.customer = customer.id;

  const otherCustomer = await prisma.account.create({
    data: {
      fullName: 'Other customer order test',
      email: 'other-customer-order-' + suffix + '@example.test',
      passwordHash: 'unused',
      role: 'CUSTOMER',
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.otherCustomer = otherCustomer.id;

  const deliveryAdmin = await prisma.account.create({
    data: {
      fullName: 'Delivery Admin ' + suffix.slice(0, 8),
      email: 'delivery-admin-' + suffix + '@example.test',
      passwordHash: 'unused',
      role: 'ADMIN',
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.deliveryAdmin = deliveryAdmin.id;

  const session = await createSession(customer.id);
  const otherSession = await createSession(otherCustomer.id);

  const category = await prisma.category.create({
    data: {
      name: 'Customer order ' + suffix,
      normalizedName: 'customer-order-' + suffix,
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.category = category.id;
  const team = await prisma.team.create({
    data: {
      name: 'Customer order ' + suffix,
      normalizedName: 'customer-order-team-' + suffix,
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.team = team.id;
  const product = await prisma.product.create({
    data: {
      name: 'Customer order ' + suffix,
      categoryId: category.id,
      teamId: team.id,
      shirtType: 'HOME',
      price: 120000,
      status: 'ACTIVE',
      variants: {
        create: { size: 'M', stockQuantity: 5, status: 'ACTIVE' },
      },
    },
    select: { id: true, variants: { select: { id: true } } },
  });
  ids.product = product.id;
  ids.variant = product.variants[0].id;

  const coupon = await prisma.coupon.create({
    data: {
      code: 'CUSTOMER-CANCEL-' + suffix.slice(0, 8).toUpperCase(),
      discountType: 'FIXED_AMOUNT',
      discountValue: 1000n,
      minOrderAmount: 0n,
      startAt: new Date(Date.now() - 3600000),
      endAt: new Date(Date.now() + 3600000),
      usageLimit: 5,
      usedCount: 1,
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.coupon = coupon.id;

  const order = await prisma.order.create({
    data: {
      customerId: customer.id,
      status: 'PENDING_CONFIRMATION',
      paymentMethod: 'COD',
      paymentStatus: 'UNPAID',
      subtotal: 240000n,
      discountAmount: 1000n,
      shippingFee: 30000n,
      totalAmount: 269000n,
      couponId: coupon.id,
      couponCodeSnapshot: 'CUSTOMER-CANCEL-' + suffix.slice(0, 8).toUpperCase(),
      recipientNameSnapshot: 'Test recipient',
      recipientPhoneSnapshot: '0912345678',
      provinceSnapshot: 'Ha Noi',
      wardSnapshot: 'Test ward',
      detailAddressSnapshot: 'Test address',
      idempotencyKey: 'customer-order-' + suffix,
      requestHash: 'a'.repeat(64),
      orderItems: {
        create: {
          productId: product.id,
          variantId: ids.variant,
          productCodeSnapshot: 'TEST-' + suffix.slice(0, 8),
          productNameSnapshot: 'Snapshot football shirt',
          shirtTypeSnapshot: 'HOME',
          sizeSnapshot: 'M',
          unitPrice: 120000,
          quantity: 2,
          lineTotal: 240000n,
        },
      },
      statusHistories: {
        create: {
          oldStatus: null,
          newStatus: 'PENDING_CONFIRMATION',
          changedByAccountId: null,
          changedByNameSnapshot: 'System',
          reason: 'Customer placed the order.',
        },
      },
    },
    select: { id: true, orderCode: true },
  });
  ids.order = order.id;

  await prisma.order.update({ where: { id: order.id }, data: { status: 'SHIPPING' } });
  await prisma.deliveryFailure.create({
    data: {
      orderId: order.id,
      adminId: deliveryAdmin.id,
      reason: 'Khách hàng không có mặt tại địa chỉ.',
      attemptedAt: new Date('2026-12-22T09:30:00.000Z'),
    },
  });

  let result = await request(null, '/api/v1/orders');
  assert.equal(result.response.status, 401);

  result = await request(session, '/api/v1/orders?page=1&limit=10');
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.items.length, 1);
  assert.equal(result.data.data.items[0].id, order.id);
  assert.equal(result.data.data.pagination.totalItems, 1);

  result = await request(session, '/api/v1/orders/' + order.id);
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.order.orderItems[0].productNameSnapshot, 'Snapshot football shirt');
  assert.equal(result.data.data.order.totalAmount, '269000');
  assert.equal(result.data.data.order.canCancel, false);
  assert.equal(result.data.data.order.deliveryFailures.length, 1);
  assert.equal(result.data.data.order.deliveryFailures[0].reason, 'Khách hàng không có mặt tại địa chỉ.');
  assert.equal(result.data.data.order.deliveryFailures[0].attemptedAt, '2026-12-22T09:30:00.000Z');
  assert.equal(result.data.data.order.deliveryFailures[0].admin.fullName, 'Delivery Admin ' + suffix.slice(0, 8));

  await prisma.order.update({ where: { id: order.id }, data: { status: 'PENDING_CONFIRMATION' } });

  result = await request(otherSession, '/api/v1/orders/' + order.id);
  assert.equal(result.response.status, 404);

  result = await request(session, '/api/v1/orders/' + order.id + '/status-history');
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.history.length, 1);
  assert.equal(result.data.data.history[0].changedByName, 'System');
  assert.equal('changedByAccountId' in result.data.data.history[0], false);

  result = await request(session, '/api/v1/orders/' + order.id + '/cancel', {
    method: 'POST',
    body: { reason: 'abc' },
  });
  assert.equal(result.response.status, 422);
  result = await request(session, '/api/v1/orders/' + order.id + '/cancel', { method: 'POST', body: {} });
  assert.equal(result.response.status, 400);
  assert.equal((await prisma.order.findUnique({ where: { id: order.id } })).status, 'PENDING_CONFIRMATION');

  result = await request(session, '/api/v1/orders/' + order.id + '/cancel', {
    method: 'POST',
    body: { reason: 'Customer changed their mind.' },
  });
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.order.id, order.id);
  assert.equal((await prisma.order.findUnique({ where: { id: order.id } })).status, 'CANCELLED');
  const cancellation = await prisma.orderStatusHistory.findFirst({
    where: { orderId: order.id, newStatus: 'CANCELLED' },
  });
  assert.equal(cancellation.reason, 'Customer changed their mind.');
  assert.equal(cancellation.changedByAccountId, customer.id);
  assert.equal((await prisma.productVariant.findUnique({ where: { id: ids.variant } })).stockQuantity, 7);
  assert.equal(await prisma.inventoryAdjustment.count({
    where: { orderId: order.id, sourceType: 'ORDER_CANCELLED' },
  }), 1);
  assert.equal((await prisma.coupon.findUnique({ where: { id: coupon.id } })).usedCount, 0);

  result = await request(session, '/api/v1/orders/' + order.id + '/cancel', {
    method: 'POST',
    body: { reason: 'Repeated cancellation.' },
  });
  assert.equal(result.response.status, 409);
  assert.equal((await prisma.productVariant.findUnique({ where: { id: ids.variant } })).stockQuantity, 7);
  assert.equal(await prisma.inventoryAdjustment.count({
    where: { orderId: order.id, sourceType: 'ORDER_CANCELLED' },
  }), 1);
  assert.equal((await prisma.coupon.findUnique({ where: { id: coupon.id } })).usedCount, 0);
});

after(async () => {
  try {
    if (server) {
      await new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections?.();
      });
    }
    if (sessions.length) {
      await querySessionStore(
        'DELETE FROM public.user_sessions WHERE sid = ANY($1::text[])',
        [sessions]
      );
    }
    await prisma.$transaction(async (tx) => {
      if (ids.order) {
        await tx.inventoryAdjustment.deleteMany({ where: { orderId: ids.order } });
        await tx.notification.deleteMany({ where: { relatedEntityId: ids.order } });
        await tx.auditLog.deleteMany({ where: { entityId: ids.order } });
        await tx.order.deleteMany({ where: { id: ids.order } });
      }
      if (ids.coupon) await tx.coupon.deleteMany({ where: { id: ids.coupon } });
      if (ids.product) await tx.product.deleteMany({ where: { id: ids.product } });
      if (ids.category) await tx.category.deleteMany({ where: { id: ids.category } });
      if (ids.team) await tx.team.deleteMany({ where: { id: ids.team } });
      if (ids.customer) await tx.account.deleteMany({ where: { id: ids.customer } });
      if (ids.otherCustomer) await tx.account.deleteMany({ where: { id: ids.otherCustomer } });
      if (ids.deliveryAdmin) await tx.account.deleteMany({ where: { id: ids.deliveryAdmin } });
    });
  } finally {
    await closeSessionPool();
    await prisma.$disconnect();
  }
});
