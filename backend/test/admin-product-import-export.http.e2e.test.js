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
const ids = { account: null, category: null, team: null, season: null, products: [], sessions: [] };
let server;
let baseUrl;
let adminSession;

async function createSession(accountId) {
  const sid = randomUUID();
  const csrfToken = randomUUID();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  await querySessionStore(
    'INSERT INTO public.user_sessions (sid, sess, expire) VALUES ($1, $2::json, $3)',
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
    .update(sid).digest('base64').replace(/=+$/, '');
  return {
    cookie: `nnkb.sid=${encodeURIComponent(`s:${sid}.${signature}`)}`,
    csrfToken,
  };
}

test('Admin Product import is row-independent, resets stock and exports JSON/XML/XLSX', async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const admin = await prisma.account.create({
    data: {
      fullName: 'Product Import Admin',
      email: `product-import-admin-${suffix}@example.test`,
      passwordHash: 'not-used-by-this-test',
      role: 'ADMIN',
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.account = admin.id;
  adminSession = await createSession(admin.id);

  let ownsCategory = false;
  let category = await prisma.category.findUnique({
    where: { normalizedName: 'clb' },
    select: { id: true },
  });
  if (!category) {
    category = await prisma.category.create({
      data: {
        name: 'CLB',
        normalizedName: 'clb',
        status: 'ACTIVE',
      },
      select: { id: true },
    });
    ownsCategory = true;
  }
  const categoryId = category.id;
  ids.category = ownsCategory ? category.id : null;
  const team = await prisma.team.create({
    data: {
      name: `Product Import Team ${suffix}`,
      normalizedName: `product-import-team-${suffix}`,
      teamType: 'CLUB',
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.team = team.id;
  const season = await prisma.season.create({
    data: { name: '2002/03', seasonType: 'CLUB', startYear: 2002, endYear: 2003, status: 'ACTIVE' },
    select: { id: true, name: true },
  });
  ids.season = season.id;

  const importUrl = `${baseUrl}/api/v1/admin/products/import`;
  const unauthorized = await fetch(importUrl, { method: 'POST' });
  assert.equal(unauthorized.status, 401);
  const missingCsrf = await fetch(importUrl, {
    method: 'POST',
    headers: { Origin: process.env.FRONTEND_URL || 'http://localhost:5173', Cookie: adminSession.cookie },
  });
  assert.equal(missingCsrf.status, 403);

  const valid = {
    productCode: 'CLIENT-IGNORED-01',
    name: `Imported shirt ${suffix}`,
    description: 'Imported by E2E',
    categoryId: categoryId,
    teamId: team.id,
    seasonId: season.id,
    seasonName: season.name,
    shirtType: 'HOME',
    price: 325000,
    status: 'INACTIVE',
    variants: [
      { size: 'M', stockQuantity: 99, status: 'INACTIVE' },
      { size: 'L', stockQuantity: 50, status: 'ACTIVE' },
    ],
  };
  const invalid = { ...valid, name: ' ', price: -1 };
  const form = new FormData();
  form.append('file', new Blob([JSON.stringify({ products: [valid, invalid] })], {
    type: 'application/json',
  }), 'products.json');
  const importedResponse = await fetch(importUrl, {
    method: 'POST',
    headers: {
      Origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      Cookie: adminSession.cookie,
      'X-CSRF-Token': adminSession.csrfToken,
    },
    body: form,
  });
  const imported = await importedResponse.json();
  assert.equal(importedResponse.status, 200, JSON.stringify(imported));
  assert.deepEqual(imported.data.summary, {
    totalRecords: 2,
    importedCount: 1,
    failedCount: 1,
  });
  assert.equal(imported.data.failed[0].rowNumber, 2);
  assert.ok(imported.data.failedRecordsDownload.content.includes('"errors"'));
  const productId = imported.data.imported[0].productId;
  ids.products.push(productId);

  const created = await prisma.product.findUnique({
    where: { id: productId },
    select: {
      productCode: true,
      status: true,
      variants: { select: { size: true, stockQuantity: true, status: true }, orderBy: { size: 'asc' } },
    },
  });
  assert.notEqual(created.productCode, valid.productCode);
  assert.equal(created.status, 'ACTIVE');
  assert.deepEqual(created.variants, [
    { size: 'L', stockQuantity: 0, status: 'ACTIVE' },
    { size: 'M', stockQuantity: 0, status: 'ACTIVE' },
  ]);

  const jsonResponse = await fetch(
    `${baseUrl}/api/v1/admin/products/export?format=json&categoryId=${categoryId}`,
    { headers: { Cookie: adminSession.cookie } }
  );
  assert.equal(jsonResponse.status, 200);
  assert.match(jsonResponse.headers.get('content-disposition'), /products\.json/);
  const exportedJson = await jsonResponse.json();
  assert.equal(exportedJson.products.length, 1);
  assert.equal(exportedJson.products[0].productCode, created.productCode);

  const xmlResponse = await fetch(
    `${baseUrl}/api/v1/admin/products/export?format=xml&categoryId=${categoryId}`,
    { headers: { Cookie: adminSession.cookie } }
  );
  assert.equal(xmlResponse.status, 200);
  assert.match(await xmlResponse.text(), /<products>/);

  const xlsxResponse = await fetch(
    `${baseUrl}/api/v1/admin/products/export?format=xlsx&categoryId=${categoryId}`,
    { headers: { Cookie: adminSession.cookie } }
  );
  assert.equal(xlsxResponse.status, 200);
  const xlsx = Buffer.from(await xlsxResponse.arrayBuffer());
  assert.equal(xlsx.readUInt32LE(0), 0x04034b50);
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
    if (ids.products.length) {
      await prisma.auditLog.deleteMany({ where: { entityId: { in: ids.products } } });
      await prisma.product.deleteMany({ where: { id: { in: ids.products } } });
    }
    if (ids.team) await prisma.team.deleteMany({ where: { id: ids.team } });
    if (ids.category) await prisma.category.deleteMany({ where: { id: ids.category } });
    if (ids.season) await prisma.season.deleteMany({ where: { id: ids.season } });
    if (ids.account) await prisma.account.deleteMany({ where: { id: ids.account } });
  } finally {
    await closeSessionPool();
    await prisma.$disconnect();
  }
});
