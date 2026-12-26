import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test, { after } from 'node:test';

import { loadDevelopmentEnvironment } from '../src/config/development-environment.js';

loadDevelopmentEnvironment();

const [
  { default: app },
  { default: prisma },
  { closeSessionPool, querySessionStore },
  { cleanupDeletedProductImages },
] = await Promise.all([
  import('../src/app.js'),
  import('../src/config/prisma.js'),
  import('../src/config/session.js'),
  import('../src/services/product-image-embedding.runtime.js'),
]);

const suffix = randomUUID();
const ids = { account: null, category: null, team: null, season: null, product: null, emptyImageProduct: null, session: null };
let server;
let baseUrl;
let adminSession;
let uploadedImageBuffer;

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
  ids.session = sid;
  const signature = createHmac('sha256', process.env.SESSION_SECRET)
    .update(sid)
    .digest('base64')
    .replace(/=+$/, '');
  return {
    cookie: `nnkb.sid=${encodeURIComponent(`s:${sid}.${signature}`)}`,
    csrfToken,
  };
}

async function createMultipartRequest(path, form, session, method = 'POST') {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      Origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      Cookie: session.cookie,
      'X-CSRF-Token': session.csrfToken,
    },
    body: form,
  });
  const text = await response.text();
  return { response, data: text ? JSON.parse(text) : null };
}

test('Admin Product create stores product, variants, initial stock history and pending image', async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const admin = await prisma.account.create({
    data: {
      fullName: 'Product Create Admin',
      email: `product-create-admin-${suffix}@example.test`,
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
        name: `Product Create Team ${suffix}`,
        normalizedName: `product-create-team-${suffix}`,
        teamType: 'CLUB',
        status: 'ACTIVE',
      },
      select: { id: true, name: true },
    });
    ids.team = team.id;
  const seasonYear = 2000;
  const season = await prisma.season.create({
    data: { name: '2000/01', seasonType: 'CLUB', startYear: seasonYear, endYear: seasonYear + 1, status: 'ACTIVE' },
    select: { id: true, name: true },
  });
  ids.season = season.id;

  uploadedImageBuffer = await readFile(
    new URL('../scripts/fixtures/test-shirt.jpg', import.meta.url)
  );

  const form = new FormData();
  form.set('seasonId', season.id);
  form.set('description', 'Created through Admin Product API E2E.');
  form.set('categoryId', categoryId);
  form.set('teamId', team.id);
  form.set('shirtType', 'HOME');
  form.set('price', '250000');
  form.set('variants', JSON.stringify([
    { size: 'M', stockQuantity: 4 },
    { size: 'L', stockQuantity: 0 },
  ]));
  form.set('imageMetadata', JSON.stringify([
    { clientId: 'primary-shirt', displayOrder: 0, isPrimary: true },
  ]));
  form.append(
    'images',
    new Blob([uploadedImageBuffer], { type: 'image/jpeg' }),
    'shirt.jpg'
  );

  const result = await createMultipartRequest(
    '/api/v1/admin/products',
    form,
    adminSession
  );
  assert.equal(result.response.status, 201, JSON.stringify(result.data));
  assert.equal(result.data.data.product.status, 'ACTIVE');
  assert.match(result.data.data.product.productCode, /^SP-/);
  assert.equal(result.data.data.product.name, `${team.name} ${season.name} HOME`);
  assert.equal(result.data.data.variants.length, 2);
  assert.deepEqual(
    result.data.data.variants.map((variant) => [variant.size, variant.stockQuantity]),
    [['L', 0], ['M', 4]]
  );
  assert.equal(result.data.data.images.length, 1);
  assert.equal(result.data.data.images[0].isPrimary, true);
  assert.equal(result.data.data.images[0].embeddingStatus, 'PENDING');
  ids.product = result.data.data.product.id;

  const imageLessProduct = await prisma.product.create({
    data: {
      name: `Image-less shirt ${suffix}`,
      categoryId: categoryId,
      teamId: team.id,
      shirtType: 'HOME',
      price: 275000,
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.emptyImageProduct = imageLessProduct.id;

  const firstImageForm = new FormData();
  firstImageForm.set('imageMetadata', JSON.stringify([
    { clientId: 'first-image' },
  ]));
  firstImageForm.set('primaryImageId', 'first-image');
  firstImageForm.append(
    'images',
    new Blob([uploadedImageBuffer], { type: 'image/jpeg' }),
    'first-image.jpg'
  );

  const firstImageResult = await createMultipartRequest(
    `/api/v1/admin/products/${ids.emptyImageProduct}`,
    firstImageForm,
    adminSession,
    'PATCH'
  );
  assert.equal(
    firstImageResult.response.status,
    200,
    JSON.stringify(firstImageResult.data)
  );
  const firstImageRows = await prisma.productImage.findMany({
    where: { productId: ids.emptyImageProduct },
    select: {
      id: true,
      isPrimary: true,
      pendingIsPrimary: true,
      embeddingStatus: true,
    },
  });
  assert.equal(firstImageRows.length, 1);
  assert.equal(firstImageRows[0].isPrimary, true);
  assert.equal(firstImageRows[0].pendingIsPrimary, null);
  assert.ok(
    ['PENDING', 'PROCESSING'].includes(firstImageRows[0].embeddingStatus),
    `Unexpected embedding status: ${firstImageRows[0].embeddingStatus}`
  );

  const adjustments = await prisma.inventoryAdjustment.findMany({
    where: { variant: { productId: ids.product } },
  });
  assert.equal(adjustments.length, 1);
  assert.equal(adjustments[0].sourceType, 'MANUAL');
  assert.equal(adjustments[0].adminId, admin.id);
  assert.equal(adjustments[0].quantityBefore, 0);
  assert.equal(adjustments[0].quantityAfter, 4);

  const audit = await prisma.auditLog.findFirst({
    where: {
      actorAccountId: admin.id,
      action: 'ADMIN_PRODUCT_CREATED',
      entityId: ids.product,
    },
  });
  assert.ok(audit);
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  if (ids.session) {
    await querySessionStore(
      'DELETE FROM public.user_sessions WHERE sid = $1',
      [ids.session]
    );
  }
  if (!ids.product && ids.category) {
    const created = await prisma.product.findFirst({
      where: { categoryId: ids.category, teamId: ids.team, seasonId: ids.season },
      select: { id: true },
    });
    ids.product = created?.id ?? null;
  }
  for (const productId of [ids.product, ids.emptyImageProduct].filter(Boolean)) {
    const images = await prisma.productImage.findMany({
      where: { productId },
      select: { id: true, imageUrl: true, pendingImageUrl: true },
    });
    if (images.length) {
      await cleanupDeletedProductImages(images.map((image) => ({
        productImageId: image.id,
        imageUrl: image.imageUrl,
        pendingImageUrl: image.pendingImageUrl,
      })));
    }
    await prisma.inventoryAdjustment.deleteMany({
      where: { variant: { productId } },
    });
    await prisma.auditLog.deleteMany({ where: { entityId: productId } });
    await prisma.product.deleteMany({ where: { id: productId } });
  }
  if (ids.team) await prisma.team.deleteMany({ where: { id: ids.team } });
  if (ids.category) await prisma.category.deleteMany({ where: { id: ids.category } });
  if (ids.season) await prisma.season.deleteMany({ where: { id: ids.season } });
  if (ids.account) await prisma.account.deleteMany({ where: { id: ids.account } });
  await closeSessionPool();
  await prisma.$disconnect();
});
