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
const ids = { accounts: [], categories: [], teams: [], products: [], variants: [], sessions: [], adjustments: [] };
let server;
let baseUrl;
let adminSession;
let customerSession;

async function createAccount(role) {
  const account = await prisma.account.create({
    data: {
      fullName: `Inventory API ${role}`,
      email: `inventory-api-${role}-${suffix}@example.test`,
      passwordHash: 'not-used-by-this-test',
      role,
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.accounts.push(account.id);
  return account.id;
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

async function request(path, session) {
  const headers = { Origin: frontendOrigin };
  if (session) headers.Cookie = session.cookie;
  const response = await fetch(`${baseUrl}${path}`, { headers });
  const text = await response.text();
  return { response, data: text ? JSON.parse(text) : null };
}

async function createFixture(name, stockQuantity, productStatus = 'ACTIVE', variantStatus = 'ACTIVE') {
  const product = await prisma.product.create({
    data: {
      name: `${name} ${suffix}`,
      categoryId: ids.categories[0],
      teamId: ids.teams[0],
      shirtType: 'HOME',
      price: 1000,
      status: productStatus,
      variants: {
        create: { size: 'M', stockQuantity, status: variantStatus },
      },
    },
    select: {
      id: true,
      productCode: true,
      name: true,
      variants: { select: { id: true, size: true, stockQuantity: true, status: true } },
    },
  });
  ids.products.push(product.id);
  ids.variants.push(product.variants[0].id);
  return { product, variant: product.variants[0] };
}

test('Admin Inventory read APIs enforce access and return filtered inventory and adjustment history', async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const adminId = await createAccount('ADMIN');
  const customerId = await createAccount('CUSTOMER');
  adminSession = await createSession(adminId);
  customerSession = await createSession(customerId);

  const category = await prisma.category.create({
    data: { name: `Inventory API ${suffix}`, normalizedName: `inventory-api-${suffix}`, status: 'ACTIVE' },
    select: { id: true },
  });
  ids.categories.push(category.id);
  const team = await prisma.team.create({
    data: { name: `Inventory API ${suffix}`, normalizedName: `inventory-api-${suffix}`, status: 'ACTIVE' },
    select: { id: true },
  });
  ids.teams.push(team.id);

  const low = await createFixture('Low stock', 2);
  const lowOne = await createFixture('Low stock one', 1);
  const lowFour = await createFixture('Low stock four', 4);
  const zeroInactive = await createFixture('Zero inactive', 0, 'INACTIVE', 'INACTIVE');
  const boundaryFive = await createFixture('Boundary five', 5);
  const healthy = await createFixture('Healthy stock', 20);

  const config = await prisma.systemConfiguration.findUnique({
    where: { configKey: 'low_stock_threshold' },
    select: { configValue: true },
  });
  const expectedThreshold = config
    ? Number(config.configValue)
    : 5;

  let result = await request('/api/v1/admin/inventory');
  assert.equal(result.response.status, 401);

  result = await request('/api/v1/admin/inventory', customerSession);
  assert.equal(result.response.status, 403);

  result = await request(`/api/v1/admin/inventory?keyword=${encodeURIComponent(suffix)}`, adminSession);
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.lowStockThreshold, expectedThreshold);
  assert.ok(result.data.data.items.some((item) => item.id === zeroInactive.variant.id));
  assert.ok(result.data.data.items.some((item) => item.id === healthy.variant.id));

  result = await request(
    `/api/v1/admin/inventory?productId=${low.product.id}&variantStatus=ACTIVE`,
    adminSession
  );
  assert.equal(result.response.status, 200);
  assert.equal(result.data.data.pagination.totalItems, 1);
  assert.equal(result.data.data.items[0].stockQuantity, 2);

  result = await request(`/api/v1/admin/inventory?lowStock=true&keyword=${encodeURIComponent(suffix)}`, adminSession);
  assert.equal(result.response.status, 200);
  assert.deepEqual(
    result.data.data.items.map((item) => item.stockQuantity).sort((a, b) => a - b),
    [1, 2, 4],
    'Low-stock filter must include only quantities greater than 0 and less than 5.'
  );
  assert.ok(result.data.data.items.some((item) => item.id === lowOne.variant.id));
  assert.ok(result.data.data.items.some((item) => item.id === low.variant.id));
  assert.ok(result.data.data.items.some((item) => item.id === lowFour.variant.id));
  assert.ok(!result.data.data.items.some((item) => item.id === zeroInactive.variant.id));
  assert.ok(!result.data.data.items.some((item) => item.id === boundaryFive.variant.id));
  assert.ok(!result.data.data.items.some((item) => item.id === healthy.variant.id));

  result = await request(`/api/v1/admin/inventory?outOfStock=true&keyword=${encodeURIComponent(suffix)}`, adminSession);
  assert.equal(result.response.status, 200);
  assert.ok(result.data.data.items.every((item) => item.stockQuantity === 0));

  result = await request(
    `/api/v1/admin/inventory?keyword=${encodeURIComponent(low.product.name)}`,
    adminSession
  );
  assert.equal(result.response.status, 200);
  assert.deepEqual(result.data.data.items.map((item) => item.id), [low.variant.id]);

  result = await request('/api/v1/admin/inventory?limit=20', adminSession);
  assert.equal(result.response.status, 400);

  const adjustment = await prisma.inventoryAdjustment.create({
    data: {
      variantId: low.variant.id,
      adminId,
      sourceType: 'MANUAL',
      quantityBefore: 4,
      quantityAfter: 2,
    },
    select: { id: true },
  });
  ids.adjustments.push(adjustment.id);

  result = await request(
    `/api/v1/admin/inventory/adjustments?productId=${low.product.id}&sourceType=MANUAL`,
    adminSession
  );
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.pagination.totalItems, 1);
  const history = result.data.data.items[0];
  assert.equal(history.id, adjustment.id);
  assert.equal(history.variantId, low.variant.id);
  assert.equal(history.quantityBefore, 4);
  assert.equal(history.quantityAfter, 2);
  assert.equal(history.sourceType, 'MANUAL');
  assert.equal(history.adminId, adminId);
  assert.equal(history.orderId, null);
  assert.equal(history.product.id, low.product.id);
  assert.equal(history.size, 'M');
  assert.equal(Object.hasOwn(history, 'reason'), false);
  assert.equal(Object.hasOwn(history, 'notes'), false);

  result = await request(
    `/api/v1/admin/inventory/adjustments?variantId=${low.variant.id}&from=2027-01-01T00:00:00.000Z`,
    adminSession
  );
  assert.equal(result.response.status, 200);
  assert.equal(result.data.data.pagination.totalItems, 0);

  result = await request('/api/v1/admin/inventory/adjustments?sourceType=INVALID', adminSession);
  assert.equal(result.response.status, 400);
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
