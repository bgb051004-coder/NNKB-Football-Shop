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
const ids = {
  accounts: [],
  products: [],
  categories: [],
  teams: [],
  sessions: [],
};
let server;
let baseUrl;
let adminId;
let customerId;
let adminSession;
let customerSession;

async function createAccount(role) {
  const account = await prisma.account.create({
    data: {
      fullName: `Bulk Delete ${role}`,
      email: `bulk-delete-${role}-${suffix}@example.test`,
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
  await querySessionStore(
    `INSERT INTO public.user_sessions (sid, sess, expire)
     VALUES ($1, $2::json, $3)`,
    [sid, JSON.stringify({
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
    }), expiresAt]
  );
  ids.sessions.push(sid);
  const signature = createHmac('sha256', process.env.SESSION_SECRET)
    .update(sid)
    .digest('base64')
    .replace(/=+$/, '');
  return {
    cookie: `nnkb.sid=${encodeURIComponent(`s:${sid}.${signature}`)}`,
    csrfToken,
  };
}

async function request(path, { method = 'GET', body, session, csrfToken } = {}) {
  const headers = { Origin: process.env.FRONTEND_URL || 'http://localhost:5173' };
  if (session) headers.Cookie = session.cookie;
  if (csrfToken !== undefined) headers['X-CSRF-Token'] = csrfToken;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await response.text();
  return { response, data: text ? JSON.parse(text) : null };
}

async function createProduct(name) {
  const product = await prisma.product.create({
    data: {
      name: `${name} ${suffix}`,
      categoryId: ids.categories[0],
      teamId: ids.teams[0],
      shirtType: 'HOME',
      price: 100000,
      status: 'ACTIVE',
      variants: {
        create: { size: 'M', stockQuantity: 0, status: 'ACTIVE' },
      },
    },
    select: {
      id: true,
      productCode: true,
      variants: { select: { id: true } },
    },
  });
  ids.products.push(product.id);
  return product;
}

test('Admin Product bulk delete enforces ownership rules, partial success, CSRF and audit', async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  adminId = await createAccount('ADMIN');
  customerId = await createAccount('CUSTOMER');
  adminSession = await createSession(adminId);
  customerSession = await createSession(customerId);

  const category = await prisma.category.create({
    data: {
      name: `Bulk Delete Category ${suffix}`,
      normalizedName: `bulk-delete-category-${suffix}`,
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.categories.push(category.id);
  const team = await prisma.team.create({
    data: {
      name: `Bulk Delete Team ${suffix}`,
      normalizedName: `bulk-delete-team-${suffix}`,
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.teams.push(team.id);

  const deletable = await createProduct('Deletable');
  const protectedProduct = await createProduct('Protected');
  const cartProduct = await createProduct('Cart cleanup');

  await prisma.productVariant.update({
    where: { id: protectedProduct.variants[0].id },
    data: { stockQuantity: 1 },
  });
  await prisma.inventoryAdjustment.create({
    data: {
      variantId: protectedProduct.variants[0].id,
      adminId,
      sourceType: 'MANUAL',
      quantityBefore: 0,
      quantityAfter: 1,
    },
  });

  const cart = await prisma.cart.create({
    data: {
      customerId,
      items: {
        create: {
          variantId: cartProduct.variants[0].id,
          quantity: 1,
        },
      },
    },
    select: { id: true },
  });

  const path = '/api/v1/admin/products/bulk-delete';
  const guest = await request(path, {
    method: 'POST',
    body: { productIds: [deletable.id] },
  });
  assert.equal(guest.response.status, 401);

  const customer = await request(path, {
    method: 'POST',
    body: { productIds: [deletable.id] },
    session: customerSession,
    csrfToken: customerSession.csrfToken,
  });
  assert.equal(customer.response.status, 403);

  const missingCsrf = await request(path, {
    method: 'POST',
    body: { productIds: [deletable.id] },
    session: adminSession,
  });
  assert.equal(missingCsrf.response.status, 403);

  for (const productIds of [[], [deletable.id, deletable.id], ['invalid-id']]) {
    const invalid = await request(path, {
      method: 'POST',
      body: { productIds },
      session: adminSession,
      csrfToken: adminSession.csrfToken,
    });
    assert.equal(invalid.response.status, 422);
  }

  const result = await request(path, {
    method: 'POST',
    body: { productIds: [deletable.id, protectedProduct.id, randomUUID(), cartProduct.id] },
    session: adminSession,
    csrfToken: adminSession.csrfToken,
  });
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.summary.requestedCount, 4);
  assert.equal(result.data.data.summary.deletedCount, 2);
  assert.equal(result.data.data.summary.failedCount, 2);
  assert.deepEqual(
    result.data.data.deleted.map((item) => item.productId).sort(),
    [deletable.id, cartProduct.id].sort()
  );
  assert.ok(result.data.data.failed.some((item) =>
    item.productId === protectedProduct.id
    && item.errorCode === 'PRODUCT_HAS_INVENTORY_HISTORY'
  ));
  assert.ok(result.data.data.failed.some((item) =>
    item.errorCode === 'PRODUCT_NOT_FOUND'
  ));

  assert.equal(await prisma.product.count({ where: { id: deletable.id } }), 0);
  assert.equal(await prisma.product.count({ where: { id: cartProduct.id } }), 0);
  assert.equal(await prisma.product.count({ where: { id: protectedProduct.id } }), 1);
  assert.equal(await prisma.cartItem.count({ where: { cartId: cart.id } }), 0);

  const audit = await prisma.auditLog.findFirst({
    where: {
      actorAccountId: adminId,
      action: 'ADMIN_PRODUCTS_BULK_DELETED',
      entityType: 'PRODUCT',
    },
    orderBy: { createdAt: 'desc' },
  });
  assert.ok(audit);
  assert.equal(audit.newData.requestedCount, 4);
  assert.equal(audit.newData.deletedCount, 2);
  assert.equal(audit.newData.failedCount, 2);
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  if (ids.sessions.length) {
    await querySessionStore(
      'DELETE FROM public.user_sessions WHERE sid = ANY($1::text[])',
      [ids.sessions]
    );
  }
  if (ids.products.length) {
    await prisma.inventoryAdjustment.deleteMany({
      where: { variant: { productId: { in: ids.products } } },
    });
    await prisma.cartItem.deleteMany({
      where: { variant: { productId: { in: ids.products } } },
    });
    await prisma.product.deleteMany({ where: { id: { in: ids.products } } });
  }
  if (ids.categories.length) {
    await prisma.category.deleteMany({ where: { id: { in: ids.categories } } });
  }
  if (ids.teams.length) {
    await prisma.team.deleteMany({ where: { id: { in: ids.teams } } });
  }
  if (adminId) {
    await prisma.auditLog.deleteMany({
      where: { actorAccountId: adminId, action: 'ADMIN_PRODUCTS_BULK_DELETED' },
    });
  }
  if (ids.accounts.length) {
    await prisma.account.deleteMany({ where: { id: { in: ids.accounts } } });
  }
  await closeSessionPool();
  await prisma.$disconnect();
});
