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
  assets: [],
  sessions: [],
};

let server;
let baseUrl;
let adminSession;
let customerSession;

async function createAccount(role) {
  const account = await prisma.account.create({
    data: {
      fullName: `Try-On API ${role}`,
      email: `try-on-api-${role}-${suffix}@example.test`,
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
} = {}) {
  const headers = { Origin: frontendOrigin };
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

const testClubCode = `MCI${suffix.slice(0, 4).toUpperCase()}`;

async function createAsset(sequence, {
  clubCode = testClubCode,
  kitType = 'HOME',
  viewType = 'FRONT',
  isActive = true,
} = {}) {
  const assetCode = `${clubCode}_${kitType}_${viewType}_${sequence}`;
  const fileName = `${assetCode}.jpg`;
  const asset = await prisma.tryOnAsset.create({
    data: {
      assetCode,
      fileName,
      storagePath: `try-on/assets/${fileName}`,
      clubCode,
      kitType,
      viewType,
      isActive,
    },
    select: { id: true },
  });
  ids.assets.push(asset.id);
  return asset.id;
}

test('Try-On asset APIs enforce access, validation, linking and public filtering', async () => {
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
    data: {
      name: `Try-On API ${suffix}`,
      normalizedName: `try-on-api-${suffix}`,
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.categories.push(category.id);

  const team = await prisma.team.create({
    data: {
      name: `Try-On API ${suffix}`,
      normalizedName: `try-on-api-${suffix}`,
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.teams.push(team.id);

  const product = await prisma.product.create({
    data: {
      name: `Try-On API product ${suffix}`,
      categoryId: category.id,
      teamId: team.id,
      shirtType: 'HOME',
      price: 1000,
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.products.push(product.id);

  const activeAssetId = await createAsset('901');
  const activeBackAssetId = await createAsset('902', { viewType: 'BACK' });
  const inactiveAssetId = await createAsset('903', { kitType: 'AWAY', isActive: false });

  const adminListPath = `/api/v1/admin/try-on-assets?clubCode=${testClubCode.toLowerCase()}&limit=100`;
  const guestList = await request(adminListPath);
  assert.equal(guestList.response.status, 401);

  const customerList = await request(adminListPath, { session: customerSession });
  assert.equal(customerList.response.status, 403);

  const adminList = await request(adminListPath, { session: adminSession });
  assert.equal(adminList.response.status, 200, JSON.stringify(adminList.data));
  assert.equal(adminList.data.data.items.length, 3);
  assert.ok(adminList.data.data.items.every((asset) => asset.assetUrl.startsWith('/uploads/try-on/')));
  assert.ok(adminList.data.data.items.every((asset) => !Object.hasOwn(asset, 'storagePath')));

  const linkPath = `/api/v1/admin/products/${product.id}/try-on-assets`;
  const publicPath = `/api/v1/products/${product.id}/try-on-assets`;

  const unauthenticatedWrite = await request(linkPath, {
    method: 'PUT',
    body: { assets: [{ assetId: activeAssetId, isDefault: true, displayOrder: 0 }] },
  });
  assert.equal(unauthenticatedWrite.response.status, 401);

  const missingCsrf = await request(linkPath, {
    method: 'PUT',
    body: { assets: [{ assetId: activeAssetId, isDefault: true, displayOrder: 0 }] },
    session: adminSession,
  });
  assert.equal(missingCsrf.response.status, 403);

  const invalidDefault = await request(linkPath, {
    method: 'PUT',
    body: {
      assets: [
        { assetId: activeAssetId, isDefault: false, displayOrder: 0 },
        { assetId: activeBackAssetId, isDefault: false, displayOrder: 1 },
      ],
    },
    session: adminSession,
    csrfToken: adminSession.csrfToken,
  });
  assert.equal(invalidDefault.response.status, 422);

  const duplicateAsset = await request(linkPath, {
    method: 'PUT',
    body: {
      assets: [
        { assetId: activeAssetId, isDefault: true, displayOrder: 0 },
        { assetId: activeAssetId, isDefault: false, displayOrder: 1 },
      ],
    },
    session: adminSession,
    csrfToken: adminSession.csrfToken,
  });
  assert.equal(duplicateAsset.response.status, 422);

  const inactiveDefault = await request(linkPath, {
    method: 'PUT',
    body: {
      assets: [{ assetId: inactiveAssetId, isDefault: true, displayOrder: 0 }],
    },
    session: adminSession,
    csrfToken: adminSession.csrfToken,
  });
  assert.equal(inactiveDefault.response.status, 409);

  const missingAsset = await request(linkPath, {
    method: 'PUT',
    body: {
      assets: [{ assetId: randomUUID(), isDefault: true, displayOrder: 0 }],
    },
    session: adminSession,
    csrfToken: adminSession.csrfToken,
  });
  assert.equal(missingAsset.response.status, 404);

  const linked = await request(linkPath, {
    method: 'PUT',
    body: {
      assets: [
        { assetId: activeAssetId, isDefault: true, displayOrder: 0 },
        { assetId: activeBackAssetId, isDefault: false, displayOrder: 1 },
        { assetId: inactiveAssetId, isDefault: false, displayOrder: 2 },
      ],
    },
    session: adminSession,
    csrfToken: adminSession.csrfToken,
  });
  assert.equal(linked.response.status, 200, JSON.stringify(linked.data));
  assert.equal(linked.data.data.items.length, 3);
  assert.equal(linked.data.data.items.filter((asset) => asset.isDefault).length, 1);

  const publicAssets = await request(publicPath);
  assert.equal(publicAssets.response.status, 200, JSON.stringify(publicAssets.data));
  assert.equal(publicAssets.data.data.items.length, 2);
  assert.ok(publicAssets.data.data.items.every((asset) => asset.isActive));
  assert.equal(publicAssets.data.data.items[0].isDefault, true);

  const adminLinked = await request(linkPath, { session: adminSession });
  assert.equal(adminLinked.response.status, 200);
  assert.equal(adminLinked.data.data.items.length, 3);

  await prisma.tryOnAsset.update({
    where: { id: activeBackAssetId },
    data: { isActive: false },
  });
  const filteredPublicAssets = await request(publicPath);
  assert.equal(filteredPublicAssets.response.status, 200);
  assert.equal(filteredPublicAssets.data.data.items.length, 1);

  const cleared = await request(linkPath, {
    method: 'PUT',
    body: { assets: [] },
    session: adminSession,
    csrfToken: adminSession.csrfToken,
  });
  assert.equal(cleared.response.status, 200);
  assert.deepEqual(cleared.data.data.items, []);

  const missingProduct = await request(
    `/api/v1/products/${randomUUID()}/try-on-assets`
  );
  assert.equal(missingProduct.response.status, 404);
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
      if (ids.products.length) {
        await tx.product.deleteMany({ where: { id: { in: ids.products } } });
      }
      if (ids.assets.length) {
        await tx.tryOnAsset.deleteMany({ where: { id: { in: ids.assets } } });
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
