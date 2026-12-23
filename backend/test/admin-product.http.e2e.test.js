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
};

let server;
let baseUrl;
let adminId;
let adminSession;
let customerSession;

async function createAccount(role) {
  const account = await prisma.account.create({
    data: {
      fullName: `Product API ${role}`,
      email: `product-api-${role}-${suffix}@example.test`,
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
    `INSERT INTO public.user_sessions (sid, sess, expire)
     VALUES ($1, $2::json, $3)`,
    [sid, JSON.stringify(sessionData), expiresAt]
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

async function request(path, {
  method = 'GET',
  body,
  session,
  csrfToken,
  origin = frontendOrigin,
} = {}) {
  const headers = {};
  if (origin) headers.Origin = origin;
  if (session) headers.Cookie = session.cookie;
  if (csrfToken !== undefined) headers['X-CSRF-Token'] = csrfToken;

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await response.text();

  return {
    response,
    data: text ? JSON.parse(text) : null,
  };
}

function patch(path, body, session, csrfToken = session?.csrfToken) {
  return request(path, {
    method: 'PATCH',
    body,
    session,
    csrfToken,
  });
}

async function createProductFixture(name, stockQuantity) {
  const product = await prisma.product.create({
    data: {
      name: `${name} ${suffix}`,
      categoryId: ids.categories[0],
      teamId: ids.teams[0],
      shirtType: 'HOME',
      price: 1000,
      status: 'ACTIVE',
      variants: {
        create: {
          size: 'M',
          stockQuantity,
          status: 'ACTIVE',
        },
      },
    },
    select: {
      id: true,
      variants: { select: { id: true, stockQuantity: true, status: true } },
    },
  });

  ids.products.push(product.id);
  ids.variants.push(...product.variants.map((variant) => variant.id));
  return { productId: product.id, variant: product.variants[0] };
}

async function countProductEvents(productId) {
  const [auditLogs, notifications] = await Promise.all([
    prisma.auditLog.count({
      where: { actorAccountId: adminId, entityId: productId },
    }),
    prisma.notification.count({
      where: { recipientAccountId: adminId, relatedEntityId: productId },
    }),
  ]);
  return { auditLogs, notifications };
}

test('Admin Product API validates authorization, stock transactions, and statuses', async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  adminId = await createAccount('ADMIN');
  const customerId = await createAccount('CUSTOMER');
  adminSession = await createSession(adminId);
  customerSession = await createSession(customerId);

  const category = await prisma.category.create({
    data: {
      name: `Product API ${suffix}`,
      normalizedName: `product-api-${suffix}`,
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.categories.push(category.id);

  const team = await prisma.team.create({
    data: {
      name: `Product API ${suffix}`,
      normalizedName: `product-api-${suffix}`,
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.teams.push(team.id);

  const fixture = await createProductFixture('Inventory fixture', 5);
  const otherFixture = await createProductFixture('Other fixture', 1);
  const stockPath =
    `/api/v1/admin/products/${fixture.productId}/variants/${fixture.variant.id}/stock`;
  const variantStatusPath =
    `/api/v1/admin/products/${fixture.productId}/variants/${fixture.variant.id}/status`;
  const productStatusPath =
    `/api/v1/admin/products/${fixture.productId}/status`;

  const guest = await patch(stockPath, { stockQuantity: 6 }, undefined);
  assert.equal(guest.response.status, 401);

  const customer = await patch(
    stockPath,
    { stockQuantity: 6 },
    customerSession
  );
  assert.equal(customer.response.status, 403);

  const missingCsrf = await request(stockPath, {
    method: 'PATCH',
    body: { stockQuantity: 6 },
    session: adminSession,
  });
  assert.equal(missingCsrf.response.status, 403);

  const invalidCsrf = await patch(
    stockPath,
    { stockQuantity: 6 },
    adminSession,
    'invalid-csrf-token'
  );
  assert.equal(invalidCsrf.response.status, 403);

  const invalidProductId = await patch(
    `/api/v1/admin/products/not-a-uuid/variants/${fixture.variant.id}/stock`,
    { stockQuantity: 6 },
    adminSession
  );
  assert.equal(invalidProductId.response.status, 400);

  for (const stockQuantity of [-1, 1.5, 2_147_483_648]) {
    const invalid = await patch(
      stockPath,
      { stockQuantity },
      adminSession
    );
    assert.notEqual(invalid.response.status, 200);
  }

  const clientAdminId = await patch(
    stockPath,
    { stockQuantity: 6, adminId: customerId },
    adminSession
  );
  assert.equal(clientAdminId.response.status, 400);

  const foreignVariant = await patch(
    `/api/v1/admin/products/${fixture.productId}/variants/${otherFixture.variant.id}/stock`,
    { stockQuantity: 6 },
    adminSession
  );
  assert.equal(foreignVariant.response.status, 404);

  const missingVariant = await patch(
    `/api/v1/admin/products/${fixture.productId}/variants/${randomUUID()}/stock`,
    { stockQuantity: 6 },
    adminSession
  );
  assert.equal(missingVariant.response.status, 404);

  let result = await patch(stockPath, { stockQuantity: 8 }, adminSession);
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.deepEqual(result.data.data, {
    variantId: fixture.variant.id,
    stockQuantity: 8,
    quantityChange: 3,
  });

  const firstAdjustment = await prisma.inventoryAdjustment.findFirst({
    where: { variantId: fixture.variant.id },
    orderBy: { createdAt: 'desc' },
  });
  assert.equal(firstAdjustment.sourceType, 'MANUAL');
  assert.equal(firstAdjustment.adminId, adminId);
  assert.equal(firstAdjustment.orderId, null);
  assert.equal(firstAdjustment.quantityBefore, 5);
  assert.equal(firstAdjustment.quantityAfter, 8);

  result = await patch(stockPath, { stockQuantity: 8 }, adminSession);
  assert.equal(result.response.status, 200);
  assert.equal(result.data.data.quantityChange, 0);
  assert.equal(
    await prisma.inventoryAdjustment.count({
      where: { variantId: fixture.variant.id },
    }),
    1
  );

  result = await patch(stockPath, { stockQuantity: 3 }, adminSession);
  assert.equal(result.data.data.quantityChange, -5);
  result = await patch(stockPath, { stockQuantity: 0 }, adminSession);
  assert.equal(result.data.data.quantityChange, -3);
  assert.equal(
    (await prisma.productVariant.findUnique({
      where: { id: fixture.variant.id },
      select: { status: true },
    })).status,
    'ACTIVE'
  );

  result = await patch(variantStatusPath, { status: 'INACTIVE' }, adminSession);
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.variant.status, 'INACTIVE');
  assert.equal(result.data.data.variant.stockQuantity, 0);

  result = await patch(stockPath, { stockQuantity: 2 }, adminSession);
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.quantityChange, 2);
  assert.equal(
    (await prisma.productVariant.findUnique({
      where: { id: fixture.variant.id },
      select: { status: true },
    })).status,
    'INACTIVE'
  );

  const concurrentResults = await Promise.all([
    patch(stockPath, { stockQuantity: 4 }, adminSession),
    patch(stockPath, { stockQuantity: 5 }, adminSession),
  ]);
  for (const concurrentResult of concurrentResults) {
    assert.equal(
      concurrentResult.response.status,
      200,
      JSON.stringify(concurrentResult.data)
    );
  }

  const concurrentAdjustments = await prisma.inventoryAdjustment.findMany({
    where: {
      variantId: fixture.variant.id,
      quantityBefore: { gte: 2 },
    },
    select: { quantityBefore: true, quantityAfter: true },
  });
  const latestTwo = concurrentAdjustments.filter(
    (adjustment) => [4, 5].includes(adjustment.quantityAfter)
  );
  assert.equal(latestTwo.length, 2);
  const adjustmentPairs = new Set(
    latestTwo.map(({ quantityBefore, quantityAfter }) =>
      `${quantityBefore}->${quantityAfter}`
    )
  );
  const responseChanges = new Map(
    concurrentResults.map(({ data }) => [
      data.data.stockQuantity,
      data.data.quantityChange,
    ])
  );
  const finalConcurrentStock = adjustmentPairs.has('4->5') ? 5 : 4;
  assert.ok(
    adjustmentPairs.has('2->4') && adjustmentPairs.has('4->5')
    || adjustmentPairs.has('2->5') && adjustmentPairs.has('5->4')
  );
  for (const adjustment of latestTwo) {
    assert.equal(
      responseChanges.get(adjustment.quantityAfter),
      adjustment.quantityAfter - adjustment.quantityBefore
    );
  }
  assert.equal(
    (await prisma.productVariant.findUnique({
      where: { id: fixture.variant.id },
      select: { stockQuantity: true },
    })).stockQuantity,
    finalConcurrentStock
  );

  const eventCountsBeforeStatusChange = await countProductEvents(fixture.productId);
  result = await patch(productStatusPath, { status: 'INACTIVE' }, adminSession);
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.product.status, 'INACTIVE');
  const eventCountsAfterStatusChange = await countProductEvents(fixture.productId);
  assert.equal(
    eventCountsAfterStatusChange.auditLogs,
    eventCountsBeforeStatusChange.auditLogs + 1
  );
  assert.equal(
    eventCountsAfterStatusChange.notifications,
    eventCountsBeforeStatusChange.notifications
  );
  const stockBeforeProductNoOp = await prisma.productVariant.findUnique({
    where: { id: fixture.variant.id },
    select: { stockQuantity: true },
  });

  const inactiveProductList = await request(
    `/api/v1/products?keyword=${encodeURIComponent(`Inventory fixture ${suffix}`)}`
  );
  assert.equal(inactiveProductList.response.status, 200);
  assert.equal(
    inactiveProductList.data.data.items.some(
      (item) => item.id === fixture.productId
    ),
    false
  );
  const inactiveProductDetail = await request(
    `/api/v1/products/${fixture.productId}`
  );
  assert.equal(inactiveProductDetail.response.status, 404);

  result = await patch(productStatusPath, { status: 'INACTIVE' }, adminSession);
  assert.equal(result.response.status, 200);
  assert.deepEqual(
    await countProductEvents(fixture.productId),
    eventCountsAfterStatusChange
  );

  result = await patch(
    variantStatusPath,
    { status: 'ACTIVE' },
    adminSession
  );
  assert.equal(result.response.status, 409);

  result = await patch(productStatusPath, { status: 'ACTIVE' }, adminSession);
  assert.equal(result.response.status, 200);
  assert.equal(result.data.data.product.status, 'ACTIVE');

  result = await patch(
    variantStatusPath,
    { status: 'ACTIVE' },
    adminSession
  );
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.variant.status, 'ACTIVE');
  assert.equal(
    result.data.data.variant.stockQuantity,
    stockBeforeProductNoOp.stockQuantity
  );

  const inactiveVariant = await patch(
    variantStatusPath,
    { status: 'INACTIVE' },
    adminSession
  );
  assert.equal(inactiveVariant.response.status, 200);
  assert.equal(
    inactiveVariant.data.data.variant.stockQuantity,
    stockBeforeProductNoOp.stockQuantity
  );

  const publicProduct = await request(`/api/v1/products/${fixture.productId}`);
  assert.equal(publicProduct.response.status, 200);
  assert.equal(
    publicProduct.data.data.product.variants.some(
      (variant) => variant.id === fixture.variant.id
    ),
    false
  );
  const variantFixture = await createProductFixture('Variant CRUD fixture', 0);
  const variantsPath = `/api/v1/admin/products/${variantFixture.productId}/variants`;
  let variantResult = await request(variantsPath, { method: 'POST', body: { size: 'xxl' }, session: adminSession, csrfToken: adminSession.csrfToken });
  assert.equal(variantResult.response.status, 201, JSON.stringify(variantResult.data));
  assert.equal(variantResult.data.data.variant.size, 'XXL');
  assert.equal(variantResult.data.data.variant.stockQuantity, 0);
  const createdVariantId = variantResult.data.data.variant.id;
  variantResult = await request(variantsPath, { method: 'POST', body: { size: 'XXL' }, session: adminSession, csrfToken: adminSession.csrfToken });
  assert.equal(variantResult.response.status, 409);
  variantResult = await request(`${variantsPath}/${createdVariantId}`, { method: 'DELETE', session: adminSession, csrfToken: adminSession.csrfToken });
  assert.equal(variantResult.response.status, 200, JSON.stringify(variantResult.data));
  assert.equal(variantResult.data.data.deleted, true);
  variantResult = await request(`${variantsPath}/${variantFixture.variant.id}`, { method: 'DELETE', session: adminSession, csrfToken: adminSession.csrfToken });
  assert.equal(variantResult.response.status, 409);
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
      await querySessionStore(
        'DELETE FROM public.user_sessions WHERE sid = $1',
        [sid]
      );
    }

    await prisma.$transaction(async (tx) => {
      if (ids.variants.length) {
        await tx.inventoryAdjustment.deleteMany({
          where: { variantId: { in: ids.variants } },
        });
      }

      if (ids.products.length) {
        await tx.product.deleteMany({
          where: { id: { in: ids.products } },
        });
      }

      if (ids.categories.length) {
        await tx.category.deleteMany({
          where: { id: { in: ids.categories } },
        });
      }

      if (ids.teams.length) {
        await tx.team.deleteMany({
          where: { id: { in: ids.teams } },
        });
      }

      if (ids.accounts.length) {
        await tx.account.deleteMany({
          where: { id: { in: ids.accounts } },
        });
      }
    });
  } finally {
    await closeSessionPool();
    await prisma.$disconnect();
  }
});
