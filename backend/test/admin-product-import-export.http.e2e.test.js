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
const ids = { account: null, category: null, team: null, products: [], sessions: [] };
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

  const category = await prisma.category.create({
    data: {
      name: `Product Import Category ${suffix}`,
      normalizedName: `product-import-category-${suffix}`,
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.category = category.id;
  const team = await prisma.team.create({
    data: {
      name: `Product Import Team ${suffix}`,
      normalizedName: `product-import-team-${suffix}`,
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.team = team.id;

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
    description: 'Mô tả ĐẶC BIỆT E2E',
    categoryId: category.id,
    teamId: team.id,
    seasonId: null,
    shirtType: 'HOME',
    price: 325000,
    unit: 'Bộ',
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
      unit: true,
      status: true,
      variants: { select: { size: true, stockQuantity: true, status: true }, orderBy: { size: 'asc' } },
    },
  });
  assert.notEqual(created.productCode, valid.productCode);
  assert.equal(created.status, 'ACTIVE');
  assert.equal(created.unit, 'Bộ');

  const searchResponse = await fetch(
    `${baseUrl}/api/v1/admin/products?categoryId=${category.id}&keyword=${encodeURIComponent('dac biet')}`,
    { headers: { Cookie: adminSession.cookie } }
  );
  const searched = await searchResponse.json();
  assert.equal(searchResponse.status, 200, JSON.stringify(searched));
  assert.equal(searched.data.items.length, 1);
  assert.equal(searched.data.items[0].id, productId);
  assert.equal(searched.data.items[0].unit, 'Bộ');
  assert.equal(searched.data.items[0].totalStock, 0);
  assert.deepEqual(created.variants, [
    { size: 'L', stockQuantity: 0, status: 'ACTIVE' },
    { size: 'M', stockQuantity: 0, status: 'ACTIVE' },
  ]);

  const jsonResponse = await fetch(
    `${baseUrl}/api/v1/admin/products/export?format=json&categoryId=${category.id}`,
    { headers: { Cookie: adminSession.cookie } }
  );
  assert.equal(jsonResponse.status, 200);
  assert.match(jsonResponse.headers.get('content-disposition'), /products\.json/);
  const exportedJson = await jsonResponse.json();
  assert.equal(exportedJson.products.length, 1);
  assert.equal(exportedJson.products[0].productCode, created.productCode);

  const xmlResponse = await fetch(
    `${baseUrl}/api/v1/admin/products/export?format=xml&categoryId=${category.id}`,
    { headers: { Cookie: adminSession.cookie } }
  );
  assert.equal(xmlResponse.status, 200);
  const exportedXml = await xmlResponse.text();
  assert.ok(exportedXml.includes(`<productCode>${created.productCode}</productCode>`));
  assert.ok(exportedXml.includes('<price>325000</price>'));
  assert.ok(exportedXml.includes('<unit>Bộ</unit>'));

  const xlsxResponse = await fetch(
    `${baseUrl}/api/v1/admin/products/export?format=xlsx&categoryId=${category.id}`,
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
    if (ids.category) await prisma.category.deleteMany({ where: { id: ids.category } });
    if (ids.team) await prisma.team.deleteMany({ where: { id: ids.team } });
    if (ids.account) await prisma.account.deleteMany({ where: { id: ids.account } });
  } finally {
    await closeSessionPool();
    await prisma.$disconnect();
  }
});
