import { createHmac, randomUUID } from 'node:crypto';
import { loadDevelopmentEnvironment } from '../../src/config/development-environment.js';

loadDevelopmentEnvironment();

const [{ default: app }, { default: prisma }, { closeSessionPool, querySessionStore }] = await Promise.all([
  import('../../src/app.js'),
  import('../../src/config/prisma.js'),
  import('../../src/config/session.js'),
]);

const origin = process.env.FRONTEND_URL || 'http://localhost:5173';

// Starts the app on a free port and records everything created through the
// helpers, so close() can remove exactly those rows from the Development DB.
export async function startHttpE2E(label) {
  const suffix = randomUUID();
  const sessions = [];
  const created = { accounts: [], orders: [], coupons: [], products: [], teams: [], seasons: [], categories: [] };

  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  async function request(session, path, { method = 'GET', body, csrf = true, headers: extraHeaders } = {}) {
    const headers = { Origin: origin, ...extraHeaders };
    if (session) headers.Cookie = session.cookie;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (method !== 'GET' && csrf) headers['X-CSRF-Token'] = session?.csrfToken ?? '';
    const response = await fetch(baseUrl + path, {
      method,
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const raw = await response.text();
    return { status: response.status, headers: response.headers, body: raw ? JSON.parse(raw) : null };
  }

  async function createAccount(role = 'CUSTOMER') {
    const account = await prisma.account.create({
      data: {
        fullName: `${label} ${role}`,
        email: `${label}-${randomUUID()}@example.test`,
        passwordHash: 'unused',
        role,
        status: 'ACTIVE',
      },
      select: { id: true },
    });
    created.accounts.push(account.id);
    return account;
  }

  async function createSession(accountId, { sid = randomUUID(), expiresInMs = 3600000 } = {}) {
    const csrfToken = randomUUID();
    const expiresAt = new Date(Date.now() + expiresInMs);
    await querySessionStore(
      'INSERT INTO public.user_sessions (sid, sess, expire) VALUES ($1, $2::json, $3)',
      [sid, JSON.stringify({
        cookie: {
          originalMaxAge: 3600000, expires: expiresAt.toISOString(),
          secure: false, httpOnly: true, path: '/', sameSite: 'lax',
        },
        accountId,
        csrfToken,
      }), expiresAt]
    );
    sessions.push(sid);
    const signature = createHmac('sha256', process.env.SESSION_SECRET)
      .update(sid).digest('base64').replace(/=+$/, '');
    return { sid, cookie: `nnkb.sid=${encodeURIComponent(`s:${sid}.${signature}`)}`, csrfToken };
  }

  async function deleteSession({ sid }) {
    await querySessionStore('DELETE FROM public.user_sessions WHERE sid = $1', [sid]);
  }

  async function createCatalog(name) {
    const data = { name: `${name} ${suffix}`, normalizedName: `${name}-${suffix}`.toLowerCase(), status: 'ACTIVE' };
    const category = await prisma.category.create({ data, select: { id: true } });
    created.categories.push(category.id);
    const team = await prisma.team.create({ data, select: { id: true } });
    created.teams.push(team.id);
    return { categoryId: category.id, teamId: team.id };
  }

  async function createSeason(name) {
    const season = await prisma.season.create({
      data: { name: `${name} ${suffix.slice(0, 8)}`, startYear: 2026, endYear: 2027, status: 'ACTIVE' },
      select: { id: true },
    });
    created.seasons.push(season.id);
    return season;
  }

  async function createProduct({ stock = 5, ...data }) {
    const product = await prisma.product.create({
      data: {
        shirtType: 'HOME', price: 120000, status: 'ACTIVE', ...data,
        variants: { create: { size: 'M', stockQuantity: stock, status: 'ACTIVE' } },
      },
      select: { id: true, name: true, price: true, variants: { select: { id: true } } },
    });
    created.products.push(product.id);
    return { ...product, variantId: product.variants[0].id };
  }

  // Checkout needs a shipping fee. Adds one only when the database has none.
  let addedShippingFee = false;
  async function ensureShippingFee() {
    const { count } = await prisma.systemConfiguration.createMany({
      data: [{ configKey: 'shipping_fee', configValue: 30000 }],
      skipDuplicates: true,
    });
    addedShippingFee ||= count === 1;
  }

  async function createAddress(customerId) {
    return prisma.address.create({
      data: {
        customerId, recipientName: 'Test recipient', recipientPhone: '0912345678',
        province: 'Secret province', ward: 'Secret ward', detailAddress: 'Secret street', isDefault: true,
      },
      select: { id: true },
    });
  }

  // Places an order through the API, so stock, coupon and history are real.
  async function checkout(session, { addressId, product, quantity = 1, ...body }) {
    const config = await request(null, '/api/v1/checkout/config');
    return request(session, '/api/v1/orders', {
      method: 'POST',
      headers: { 'Idempotency-Key': `${label}-${randomUUID()}` },
      body: {
        addressId,
        items: [{ variantId: product.variantId, quantity, expectedUnitPrice: product.price }],
        expectedShippingFee: config.body.data.shippingFee,
        ...body,
      },
    });
  }

  async function createOrder(customerId, products, data = {}) {
    const subtotal = products.reduce((sum, product) => sum + BigInt(product.price), 0n);
    const order = await prisma.order.create({
      data: {
        customerId, status: 'PENDING_CONFIRMATION', paymentMethod: 'COD', paymentStatus: 'UNPAID',
        subtotal, discountAmount: 0n, shippingFee: 30000n, totalAmount: subtotal + 30000n,
        recipientNameSnapshot: 'Test recipient', recipientPhoneSnapshot: '0912345678',
        provinceSnapshot: 'Secret province', wardSnapshot: 'Secret ward', detailAddressSnapshot: 'Secret street',
        idempotencyKey: `${label}-${randomUUID()}`, requestHash: 'a'.repeat(64),
        orderItems: {
          create: products.map((product) => ({
            productId: product.id, variantId: product.variantId,
            productCodeSnapshot: 'TEST-CODE', productNameSnapshot: product.name,
            shirtTypeSnapshot: 'HOME', sizeSnapshot: 'M',
            unitPrice: product.price, quantity: 1, lineTotal: BigInt(product.price),
          })),
        },
        statusHistories: {
          create: {
            oldStatus: null, newStatus: 'PENDING_CONFIRMATION',
            changedByNameSnapshot: 'Private staff name', reason: 'Private reason',
          },
        },
        ...data,
      },
      select: { id: true, orderCode: true },
    });
    created.orders.push(order.id);
    return order;
  }

  async function createCoupon(data) {
    const coupon = await prisma.coupon.create({
      data: {
        discountType: 'PERCENTAGE', discountValue: 10n, minOrderAmount: 0n,
        startAt: new Date(Date.now() - 3600000), endAt: new Date(Date.now() + 3600000),
        status: 'ACTIVE', ...data,
      },
      select: { id: true, code: true },
    });
    created.coupons.push(coupon.id);
    return coupon;
  }

  async function close() {
    try {
      await new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections?.();
      });
      if (sessions.length) {
        await querySessionStore('DELETE FROM public.user_sessions WHERE sid = ANY($1::text[])', [sessions]);
      }
      const byId = (ids) => ({ where: { id: { in: ids } } });
      const [placedOrders, variants] = await Promise.all([
        prisma.order.findMany({ where: { customerId: { in: created.accounts } }, select: { id: true } }),
        prisma.productVariant.findMany({ where: { productId: { in: created.products } }, select: { id: true } }),
      ]);
      const orderIds = placedOrders.map((order) => order.id);
      const variantIds = variants.map((variant) => variant.id);
      const checkoutCount = placedOrders.length - created.orders.length;
      await prisma.$transaction([
        prisma.notification.deleteMany({ where: { relatedEntityId: { in: [...orderIds, ...variantIds] } } }),
        prisma.auditLog.deleteMany({
          where: { OR: [{ entityId: { in: orderIds } }, { actorAccountId: { in: created.accounts } }] },
        }),
        prisma.inventoryAdjustment.deleteMany({ where: { variantId: { in: variantIds } } }),
        // Orders placed through the API also raised the daily order count.
        ...(checkoutCount > 0 ? [prisma.businessStatistic.updateMany({
          where: { metricType: 'DAILY_ORDER_COUNT', statisticDate: new Date(new Date().setUTCHours(0, 0, 0, 0)) },
          data: { metricValue: { decrement: BigInt(checkoutCount) } },
        })] : []),
        prisma.order.deleteMany(byId(orderIds)),
        prisma.account.deleteMany(byId(created.accounts)),
        prisma.coupon.deleteMany(byId(created.coupons)),
        prisma.product.deleteMany(byId(created.products)),
        prisma.season.deleteMany(byId(created.seasons)),
        prisma.team.deleteMany(byId(created.teams)),
        prisma.category.deleteMany(byId(created.categories)),
        ...(addedShippingFee ? [prisma.systemConfiguration.deleteMany({ where: { configKey: 'shipping_fee' } })] : []),
      ]);
    } finally {
      await closeSessionPool();
      await prisma.$disconnect();
    }
  }

  return {
    prisma, suffix, baseUrl, request, close,
    createAccount, createSession, deleteSession, createCatalog, createSeason, createProduct, createOrder, createCoupon,
    createAddress, checkout, ensureShippingFee,
  };
}
