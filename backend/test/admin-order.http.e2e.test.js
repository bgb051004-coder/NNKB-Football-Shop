import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import test, { after } from 'node:test';

import { loadDevelopmentEnvironment } from '../src/config/development-environment.js';

loadDevelopmentEnvironment();

const [
  { default: app },
  { default: prisma },
  { closeSessionPool, querySessionStore },
] = await Promise.all([
  import('../src/app.js'),
  import('../src/config/prisma.js'),
  import('../src/config/session.js'),
]);

const suffix = randomUUID();
const frontendOrigin = process.env.FRONTEND_URL || 'http://localhost:5173';
const ids = {
  accounts: [],
  categories: [],
  teams: [],
  products: [],
  variants: [],
  sessions: [],
  orders: [],
  coupons: [],
  adjustments: [],
  statisticSnapshots: [],
};
let server;
let baseUrl;

async function createAccount(role) {
  const account = await prisma.account.create({
    data: {
      fullName: `Order API ${role}`,
      email: `order-api-${role}-${suffix}@example.test`,
      passwordHash: 'not-used-by-this-test',
      role,
      status: 'ACTIVE',
    },
    select: { id: true, fullName: true },
  });
  ids.accounts.push(account.id);
  return account;
}

async function createSession(accountId) {
  const sid = randomUUID();
  const csrfToken = randomUUID();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  const sessionData = {
    cookie: {
      originalMaxAge: 60 * 60 * 1000,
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
  ids.sessions.push(sid);
  const signature = createHmac('sha256', process.env.SESSION_SECRET)
    .update(sid).digest('base64').replace(/=+$/, '');
  return {
    cookie: `nnkb.sid=${encodeURIComponent(`s:${sid}.${signature}`)}`,
    csrfToken,
  };
}

async function request(path, session, body) {
  const headers = { Origin: frontendOrigin };
  if (session) {
    headers.Cookie = session.cookie;
    headers['X-CSRF-Token'] = session.csrfToken;
  }
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  return { response, data: text ? JSON.parse(text) : null };
}


async function getRequest(path, session) {
  const headers = { Origin: frontendOrigin };
  if (session) headers.Cookie = session.cookie;
  const response = await fetch(`${baseUrl}${path}`, { method: 'GET', headers });
  const text = await response.text();
  return { response, data: text ? JSON.parse(text) : null };
}

test('Admin rejection restores stock once and records inventory/order history atomically', async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const admin = await createAccount('ADMIN');
  const customer = await createAccount('CUSTOMER');
  const adminSession = await createSession(admin.id);
  const customerSession = await createSession(customer.id);

  const category = await prisma.category.create({
    data: {
      name: `Order API ${suffix}`,
      normalizedName: `order-api-${suffix}`,
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.categories.push(category.id);

  const team = await prisma.team.create({
    data: {
      name: `Order API ${suffix}`,
      normalizedName: `order-api-${suffix}`,
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.teams.push(team.id);

  const product = await prisma.product.create({
    data: {
      name: `Order rejection fixture ${suffix}`,
      categoryId: category.id,
      teamId: team.id,
      shirtType: 'HOME',
      price: 1000,
      status: 'ACTIVE',
      variants: {
        create: { size: 'M', stockQuantity: 3, status: 'ACTIVE' },
      },
    },
    select: {
      id: true,
      variants: { select: { id: true } },
    },
  });
  ids.products.push(product.id);
  ids.variants.push(product.variants[0].id);

  const coupon = await prisma.coupon.create({
    data: {
      code: `ORDER-${suffix.slice(0, 8).toUpperCase()}`,
      discountType: 'FIXED_AMOUNT',
      discountValue: 100n,
      minOrderAmount: 0n,
      startAt: new Date(Date.now() - 60 * 60 * 1000),
      endAt: new Date(Date.now() + 60 * 60 * 1000),
      usageLimit: 10,
      usedCount: 1,
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.coupons.push(coupon.id);

  const order = await prisma.order.create({
    data: {
      customerId: customer.id,
      status: 'PENDING_CONFIRMATION',
      paymentMethod: 'COD',
      paymentStatus: 'UNPAID',
      subtotal: 2000n,
      discountAmount: 100n,
      shippingFee: 0n,
      totalAmount: 1900n,
      couponId: coupon.id,
      couponCodeSnapshot: `ORDER-${suffix.slice(0, 8).toUpperCase()}`,
      recipientNameSnapshot: 'Order API Customer',
      recipientPhoneSnapshot: '0912345678',
      provinceSnapshot: 'Ha Noi',
      wardSnapshot: 'Phuong Test',
      detailAddressSnapshot: 'Test address',
      idempotencyKey: `order-test-${suffix}`,
      requestHash: 'a'.repeat(64),
      orderItems: {
        create: {
          productId: product.id,
          variantId: product.variants[0].id,
          productCodeSnapshot: 'SP-TEST',
          productNameSnapshot: 'Order rejection fixture',
          shirtTypeSnapshot: 'HOME',
          sizeSnapshot: 'M',
          unitPrice: 1000,
          quantity: 2,
          lineTotal: 2000n,
        },
      },
    },
    select: { id: true, orderCode: true },
  });
  ids.orders.push(order.id);

  // Admin Order read APIs: authentication, role guard, filters, snapshots and serialization.
  let readResult = await getRequest('/api/v1/admin/orders', null);
  assert.equal(readResult.response.status, 401);
  readResult = await getRequest('/api/v1/admin/orders', customerSession);
  assert.equal(readResult.response.status, 403);
  readResult = await getRequest('/api/v1/admin/orders?status=INVALID', adminSession);
  assert.equal(readResult.response.status, 422);
  readResult = await getRequest(`/api/v1/admin/orders?keyword=${encodeURIComponent(order.orderCode)}&page=1&limit=5`, adminSession);
  assert.equal(readResult.response.status, 200, JSON.stringify(readResult.data));
  assert.equal(readResult.data.data.items.length, 1);
  assert.equal(readResult.data.data.items[0].id, order.id);
  assert.equal(readResult.data.data.items[0].customer.email, `order-api-CUSTOMER-${suffix}@example.test`);
  assert.equal(readResult.data.data.items[0].totalAmount, '1900');
  assert.deepEqual(readResult.data.data.pagination, { page: 1, limit: 5, totalItems: 1, totalPages: 1 });

  readResult = await getRequest(`/api/v1/admin/orders/${order.id}`, null);
  assert.equal(readResult.response.status, 401);
  readResult = await getRequest(`/api/v1/admin/orders/not-a-uuid`, adminSession);
  assert.equal(readResult.response.status, 422);
  readResult = await getRequest(`/api/v1/admin/orders/${randomUUID()}`, adminSession);
  assert.equal(readResult.response.status, 404);
  readResult = await getRequest(`/api/v1/admin/orders/${order.id}`, adminSession);
  assert.equal(readResult.response.status, 200, JSON.stringify(readResult.data));
  assert.equal(readResult.data.data.order.orderCode, order.orderCode);
  assert.equal(readResult.data.data.order.customer.id, customer.id);
  assert.equal(readResult.data.data.order.customer.email, `order-api-CUSTOMER-${suffix}@example.test`);
  assert.equal(readResult.data.data.order.recipientNameSnapshot, 'Order API Customer');
  assert.equal(readResult.data.data.order.orderItems[0].productNameSnapshot, 'Order rejection fixture');
  assert.equal(readResult.data.data.order.orderItems[0].lineTotal, '2000');
  assert.equal(readResult.data.data.order.codPayment, null);
  assert.equal(readResult.data.data.order.statusHistories.length, 0);
  assert.equal(readResult.data.data.order.deliveryFailures.length, 0);
  assert.equal('passwordHash' in readResult.data.data.order.customer, false);

  let result = await request(`/api/v1/admin/orders/${order.id}/reject`, null, {
    reason: 'Không đủ hàng để xử lý đơn.',
  });
  assert.equal(result.response.status, 401);

  result = await request(`/api/v1/admin/orders/${order.id}/reject`, customerSession, {
    reason: 'Không đủ hàng để xử lý đơn.',
  });
  assert.equal(result.response.status, 403);

  result = await request(`/api/v1/admin/orders/${order.id}/reject`, adminSession, {
    reason: '   ',
  });
  assert.equal(result.response.status, 422);

  const concurrentRejectResults = await Promise.all([
    request(`/api/v1/admin/orders/${order.id}/reject`, adminSession, {
      reason: 'Không đủ hàng để xử lý đơn.',
    }),
    request(`/api/v1/admin/orders/${order.id}/reject`, adminSession, {
      reason: 'Yêu cầu từ chối đồng thời thứ hai.',
    }),
  ]);
  assert.deepEqual(
    concurrentRejectResults.map(({ response }) => response.status).sort((a, b) => a - b),
    [200, 409]
  );
  result = concurrentRejectResults.find(({ response }) => response.status === 200);
  assert.equal(result.data.data.status, 'REJECTED');
  assert.equal(result.data.data.totalAmount, '1900');
  assert.equal(typeof result.data.data.totalAmount, 'string');
  assert.equal(await prisma.coupon.findUnique({ where: { id: coupon.id }, select: { usedCount: true } }).then((row) => row.usedCount), 0);

  const variantAfterReject = await prisma.productVariant.findUnique({
    where: { id: product.variants[0].id },
    select: { stockQuantity: true },
  });
  assert.equal(variantAfterReject.stockQuantity, 5);

  const adjustments = await prisma.inventoryAdjustment.findMany({
    where: { orderId: order.id, sourceType: 'ORDER_REJECTED' },
  });
  assert.equal(adjustments.length, 1);
  assert.equal(adjustments[0].quantityBefore, 3);
  assert.equal(adjustments[0].quantityAfter, 5);

  const histories = await prisma.orderStatusHistory.findMany({
    where: { orderId: order.id },
  });
  assert.equal(histories.length, 1);
  assert.equal(histories[0].oldStatus, 'PENDING_CONFIRMATION');
  assert.equal(histories[0].newStatus, 'REJECTED');
  assert.equal(histories[0].changedByAccountId, admin.id);

  result = await request(`/api/v1/admin/orders/${order.id}/reject`, adminSession, {
    reason: 'Retry must not restore stock twice.',
  });
  assert.equal(result.response.status, 409);

  const variantAfterRetry = await prisma.productVariant.findUnique({
    where: { id: product.variants[0].id },
    select: { stockQuantity: true },
  });
  assert.equal(variantAfterRetry.stockQuantity, 5);
  assert.equal(
    await prisma.inventoryAdjustment.count({
      where: { orderId: order.id, sourceType: 'ORDER_REJECTED' },
    }),
    1
  );

  // Simulate a second order whose stock was already deducted by checkout.
  await prisma.productVariant.update({
    where: { id: product.variants[0].id },
    data: { stockQuantity: 4 },
  });
  const lifecycleOrder = await prisma.order.create({
    data: {
      customerId: customer.id,
      status: 'PENDING_CONFIRMATION',
      paymentMethod: 'COD',
      paymentStatus: 'UNPAID',
      subtotal: 1000n,
      discountAmount: 0n,
      shippingFee: 0n,
      totalAmount: 1000n,
      recipientNameSnapshot: 'Order API Customer',
      recipientPhoneSnapshot: '0912345678',
      provinceSnapshot: 'Ha Noi',
      wardSnapshot: 'Phuong Test',
      detailAddressSnapshot: 'Lifecycle test address',
      idempotencyKey: `lifecycle-order-${suffix}`,
      requestHash: 'b'.repeat(64),
      orderItems: {
        create: {
          productId: product.id,
          variantId: product.variants[0].id,
          productCodeSnapshot: 'SP-TEST',
          productNameSnapshot: 'Order lifecycle fixture',
          shirtTypeSnapshot: 'HOME',
          sizeSnapshot: 'M',
          unitPrice: 1000,
          quantity: 1,
          lineTotal: 1000n,
        },
      },
    },
    select: { id: true },
  });
  ids.orders.push(lifecycleOrder.id);

  const concurrentConfirmResults = await Promise.all([
    request(`/api/v1/admin/orders/${lifecycleOrder.id}/confirm`, adminSession),
    request(`/api/v1/admin/orders/${lifecycleOrder.id}/confirm`, adminSession),
  ]);
  assert.deepEqual(
    concurrentConfirmResults.map(({ response }) => response.status).sort((a, b) => a - b),
    [200, 409]
  );
  result = concurrentConfirmResults.find(({ response }) => response.status === 200);
  assert.equal(result.data.data.status, 'CONFIRMED');
  assert.equal(
    await prisma.orderStatusHistory.count({
      where: { orderId: lifecycleOrder.id, oldStatus: 'PENDING_CONFIRMATION', newStatus: 'CONFIRMED' },
    }),
    1
  );

  result = await request(`/api/v1/admin/orders/${lifecycleOrder.id}/ship`, adminSession);
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.status, 'SHIPPING');

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    result = await request(`/api/v1/admin/orders/${lifecycleOrder.id}/delivery-failures`, adminSession, {
      reason: `Giao thất bại lần ${attempt}`,
    });
    assert.equal(result.response.status, 201, JSON.stringify(result.data));
    assert.equal(result.data.data.failureCount, attempt);
  }

  // Two Admin requests compete to record the third and final delivery failure.
  const concurrentFailureResults = await Promise.all([
    request(`/api/v1/admin/orders/${lifecycleOrder.id}/delivery-failures`, adminSession, {
      reason: 'Giao thất bại lần thứ ba - request A',
    }),
    request(`/api/v1/admin/orders/${lifecycleOrder.id}/delivery-failures`, adminSession, {
      reason: 'Giao thất bại lần thứ ba - request B',
    }),
  ]);
  assert.deepEqual(
    concurrentFailureResults.map(({ response }) => response.status).sort((a, b) => a - b),
    [201, 409]
  );
  const successfulFailure = concurrentFailureResults.find(({ response }) => response.status === 201);
  assert.equal(successfulFailure.data.data.failureCount, 3);
  assert.equal(
    await prisma.deliveryFailure.count({ where: { orderId: lifecycleOrder.id } }),
    3
  );

  result = await request(`/api/v1/admin/orders/${lifecycleOrder.id}/delivery-failures`, adminSession, {
    reason: 'Không được vượt quá ba lần.',
  });
  assert.equal(result.response.status, 409);

  result = await request(`/api/v1/admin/orders/${lifecycleOrder.id}/cancel`, adminSession, {
    reason: 'Đã giao thất bại đủ ba lần.',
  });
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.status, 'CANCELLED');

  const variantAfterCancel = await prisma.productVariant.findUnique({
    where: { id: product.variants[0].id },
    select: { stockQuantity: true },
  });
  assert.equal(variantAfterCancel.stockQuantity, 5);
  assert.equal(
    await prisma.inventoryAdjustment.count({
      where: { orderId: lifecycleOrder.id, sourceType: 'DELIVERY_FAILURE_CANCELLED' },
    }),
    1
  );

  // A separate order exercises delivery statistics and COD collection.
  await prisma.productVariant.update({
    where: { id: product.variants[0].id },
    data: { stockQuantity: 4 },
  });
  const deliveredOrder = await prisma.order.create({
    data: {
      customerId: customer.id,
      status: 'SHIPPING',
      paymentMethod: 'COD',
      paymentStatus: 'UNPAID',
      subtotal: 1000n,
      discountAmount: 0n,
      shippingFee: 0n,
      totalAmount: 1000n,
      recipientNameSnapshot: 'Order API Customer',
      recipientPhoneSnapshot: '0912345678',
      provinceSnapshot: 'Ha Noi',
      wardSnapshot: 'Phuong Test',
      detailAddressSnapshot: 'Delivered test address',
      idempotencyKey: `delivered-order-${suffix}`,
      requestHash: 'c'.repeat(64),
      orderItems: {
        create: {
          productId: product.id,
          variantId: product.variants[0].id,
          productCodeSnapshot: 'SP-TEST',
          productNameSnapshot: 'Delivered order fixture',
          shirtTypeSnapshot: 'HOME',
          sizeSnapshot: 'M',
          unitPrice: 1000,
          quantity: 1,
          lineTotal: 1000n,
        },
      },
    },
    select: { id: true },
  });
  ids.orders.push(deliveredOrder.id);

  const statisticDate = new Date();
  statisticDate.setUTCHours(0, 0, 0, 0);
  const statisticKeys = [
    { metricType: 'DAILY_REVENUE', dimensionType: 'ALL', dimensionKey: 'ALL' },
    { metricType: 'DAILY_PRODUCT_SALES', dimensionType: 'PRODUCT', dimensionKey: product.id },
  ];
  const statisticBefore = await prisma.businessStatistic.findMany({
    where: {
      statisticDate,
      OR: statisticKeys,
    },
    select: { metricType: true, dimensionType: true, dimensionKey: true, metricValue: true },
  });
  for (const key of statisticKeys) {
    const before = statisticBefore.find((row) => row.metricType === key.metricType && row.dimensionType === key.dimensionType && row.dimensionKey === key.dimensionKey);
    ids.statisticSnapshots.push({
      statisticDate,
      ...key,
      existed: Boolean(before),
      metricValue: before?.metricValue ?? null,
    });
  }

  result = await request(`/api/v1/admin/orders/${deliveredOrder.id}/deliver`, adminSession);
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.status, 'DELIVERED');
  assert.equal(result.data.data.paymentStatus, 'UNPAID');

  const statisticAfter = await prisma.businessStatistic.findMany({
    where: { statisticDate, OR: statisticKeys },
    select: { metricType: true, dimensionType: true, dimensionKey: true, metricValue: true },
  });
  for (const key of statisticKeys) {
    const before = statisticBefore.find((row) => row.metricType === key.metricType && row.dimensionType === key.dimensionType && row.dimensionKey === key.dimensionKey);
    const after = statisticAfter.find((row) => row.metricType === key.metricType && row.dimensionType === key.dimensionType && row.dimensionKey === key.dimensionKey);
    assert.equal(after.metricValue, (before?.metricValue ?? 0n) + 1000n * (key.metricType === 'DAILY_PRODUCT_SALES' ? 0n : 1n) + (key.metricType === 'DAILY_PRODUCT_SALES' ? 1n : 0n));
  }

  const concurrentPaymentResults = await Promise.all([
    request(`/api/v1/admin/orders/${deliveredOrder.id}/confirm-payment`, adminSession),
    request(`/api/v1/admin/orders/${deliveredOrder.id}/confirm-payment`, adminSession),
  ]);
  assert.deepEqual(
    concurrentPaymentResults.map(({ response }) => response.status).sort((a, b) => a - b),
    [200, 409]
  );
  result = concurrentPaymentResults.find(({ response }) => response.status === 200);
  assert.equal(result.data.data.amount, '1000');
  assert.equal(result.data.data.confirmedByAdminId, admin.id);
  assert.equal(await prisma.cODPayment.count({ where: { orderId: deliveredOrder.id } }), 1);

  const paidOrder = await prisma.order.findUnique({
    where: { id: deliveredOrder.id },
    select: { paymentStatus: true },
  });
  assert.equal(paidOrder.paymentStatus, 'PAID');

  result = await request(`/api/v1/admin/orders/${deliveredOrder.id}/confirm-payment`, adminSession);
  assert.equal(result.response.status, 409);
});

after(async () => {
  try {
    if (server) {
      await new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections?.();
      });
    }
    for (const sid of ids.sessions) {
      await querySessionStore('DELETE FROM public.user_sessions WHERE sid = $1', [sid]);
    }
    await prisma.$transaction(async (tx) => {
      for (const snapshot of ids.statisticSnapshots) {
        const where = {
          statisticDate_metricType_dimensionType_dimensionKey: {
            statisticDate: snapshot.statisticDate,
            metricType: snapshot.metricType,
            dimensionType: snapshot.dimensionType,
            dimensionKey: snapshot.dimensionKey,
          },
        };
        if (snapshot.existed) {
          await tx.businessStatistic.update({ where, data: { metricValue: snapshot.metricValue } });
        } else {
          await tx.businessStatistic.deleteMany({
            where: {
              statisticDate: snapshot.statisticDate,
              metricType: snapshot.metricType,
              dimensionType: snapshot.dimensionType,
              dimensionKey: snapshot.dimensionKey,
            },
          });
        }
      }
      if (ids.orders.length) {
        await tx.inventoryAdjustment.deleteMany({ where: { orderId: { in: ids.orders } } });
        await tx.notification.deleteMany({
          where: { relatedEntityType: 'ORDER', relatedEntityId: { in: ids.orders } },
        });
        await tx.auditLog.deleteMany({
          where: { entityType: 'ORDER', entityId: { in: ids.orders } },
        });
        await tx.order.deleteMany({ where: { id: { in: ids.orders } } });
      }
      if (ids.coupons.length) {
        await tx.coupon.deleteMany({ where: { id: { in: ids.coupons } } });
      }
      if (ids.variants.length) {
        await tx.inventoryAdjustment.deleteMany({ where: { variantId: { in: ids.variants } } });
      }
      if (ids.products.length) {
        await tx.product.deleteMany({ where: { id: { in: ids.products } } });
      }
      if (ids.categories.length) {
        await tx.category.deleteMany({ where: { id: { in: ids.categories } } });
      }
      if (ids.teams.length) {
        await tx.team.deleteMany({ where: { id: { in: ids.teams } } });
      }
      if (ids.accounts.length) {
        await tx.account.deleteMany({ where: { id: { in: ids.accounts } } });
      }
    });
  } finally {
    await closeSessionPool();
    await prisma.$disconnect();
  }
});
