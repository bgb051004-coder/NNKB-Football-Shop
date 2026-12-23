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
  imageStorage,
  { cleanupDeletedProductImages },
] = await Promise.all([
  import('../src/app.js'),
  import('../src/config/prisma.js'),
  import('../src/config/session.js'),
  import('../src/services/image-storage.service.js'),
  import('../src/services/product-image-embedding.runtime.js'),
]);

const suffix = randomUUID();
const ids = { account: null, customer: null, category: null, team: null, products: [], sessions: [] };
let server;
let baseUrl;
let adminSession;

async function createSession(accountId) {
  const sid = randomUUID();
  const csrfToken = randomUUID();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  await querySessionStore(
    `INSERT INTO public.user_sessions (sid, sess, expire) VALUES ($1, $2::json, $3)`,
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

async function post(path, body, session = adminSession) {
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: {
      Origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      ...(session ? { Cookie: session.cookie } : {}),
      ...(session ? { 'X-CSRF-Token': session.csrfToken } : {}),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  return { response, data: text ? JSON.parse(text) : null };
}

test('Admin Product copy duplicates metadata, variants and independent image files', async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const admin = await prisma.account.create({
    data: {
      fullName: 'Product Copy Admin',
      email: `product-copy-admin-${suffix}@example.test`,
      passwordHash: 'not-used-by-this-test',
      role: 'ADMIN',
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.account = admin.id;
  adminSession = await createSession(admin.id);
  const customer = await prisma.account.create({
    data: {
      fullName: 'Product Copy Customer',
      email: `product-copy-customer-${suffix}@example.test`,
      passwordHash: 'not-used-by-this-test',
      role: 'CUSTOMER',
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.customer = customer.id;
  const customerSession = await createSession(customer.id);

  const category = await prisma.category.create({
    data: {
      name: `Product Copy Category ${suffix}`,
      normalizedName: `product-copy-category-${suffix}`,
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.category = category.id;
  const team = await prisma.team.create({
    data: {
      name: `Product Copy Team ${suffix}`,
      normalizedName: `product-copy-team-${suffix}`,
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.team = team.id;

  const product = await prisma.product.create({
    data: {
      name: `Copy source ${suffix}`,
      description: 'Copy source description',
      categoryId: category.id,
      teamId: team.id,
      shirtType: 'HOME',
      price: 275000,
      status: 'ACTIVE',
      variants: {
        create: [
          { size: 'M', stockQuantity: 8, status: 'ACTIVE' },
          { size: 'L', stockQuantity: 3, status: 'ACTIVE' },
        ],
      },
    },
    select: { id: true, productCode: true },
  });
  ids.products.push(product.id);

  const imageBuffer = await readFile(
    new URL('../scripts/fixtures/test-shirt.jpg', import.meta.url)
  );
  const stagedKey = await imageStorage.saveStagedImage(imageBuffer, 'jpg');
  const imageKey = await imageStorage.finalizeStagedImage(stagedKey);
  const sourceImage = await prisma.productImage.create({
    data: {
      productId: product.id,
      imageUrl: imageStorage.getImagePublicUrl(imageKey),
      isPrimary: true,
      displayOrder: 0,
      embeddingStatus: 'PENDING',
    },
    select: { id: true, imageUrl: true },
  });

  const copyPath = `/api/v1/admin/products/${product.id}/copy`;
  const guestCopy = await post(copyPath, {}, null);
  assert.equal(guestCopy.response.status, 401);
  const customerCopy = await post(copyPath, {}, customerSession);
  assert.equal(customerCopy.response.status, 403);
  const noCsrfCopy = await fetch(`${baseUrl}${copyPath}`, {
    method: 'POST',
    headers: {
      Origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      Cookie: adminSession.cookie,
    },
  });
  assert.equal(noCsrfCopy.status, 403);

  const single = await post(copyPath, {});
  assert.equal(single.response.status, 201, JSON.stringify(single.data));
  const copiedProduct = single.data.data.product;
  ids.products.push(copiedProduct.id);
  assert.notEqual(copiedProduct.id, product.id);
  assert.notEqual(copiedProduct.productCode, product.productCode);
  assert.equal(copiedProduct.status, 'INACTIVE');
  assert.equal(copiedProduct.name, `Copy source ${suffix}_COPY`);
  assert.equal(copiedProduct.variants.length, 2);
  assert.deepEqual(
    copiedProduct.variants.map((variant) => [variant.size, variant.stockQuantity, variant.status]),
    [['L', 0, 'INACTIVE'], ['M', 0, 'INACTIVE']]
  );
  assert.equal(copiedProduct.images.length, 1);
  assert.equal(copiedProduct.images[0].isPrimary, true);
  assert.ok(['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'].includes(copiedProduct.images[0].embeddingStatus));
  assert.notEqual(copiedProduct.images[0].imageUrl, sourceImage.imageUrl);

  const sourceKey = imageStorage.getProductImageStorageKey(sourceImage.imageUrl);
  const copiedKey = imageStorage.getProductImageStorageKey(copiedProduct.images[0].imageUrl);
  const [sourceFile, copiedFile] = await Promise.all([
    imageStorage.readStoredImage(sourceKey),
    imageStorage.readStoredImage(copiedKey),
  ]);
  assert.notEqual(sourceKey, copiedKey);
  assert.deepEqual(copiedFile.buffer, sourceFile.buffer);

  const audit = await prisma.auditLog.findFirst({
    where: {
      actorAccountId: admin.id,
      action: 'ADMIN_PRODUCT_COPIED',
      entityId: copiedProduct.id,
    },
  });
  assert.ok(audit);
  assert.equal(audit.newData.imageCount, 1);

  const invalidBulk = await post('/api/v1/admin/products/bulk-copy', {
    productIds: [product.id, product.id],
  });
  assert.equal(invalidBulk.response.status, 422);

  const bulk = await post('/api/v1/admin/products/bulk-copy', {
    productIds: [product.id, randomUUID()],
  });
  assert.equal(bulk.response.status, 200, JSON.stringify(bulk.data));
  assert.equal(bulk.data.data.summary.requestedCount, 2);
  assert.equal(bulk.data.data.summary.copiedCount, 1);
  assert.equal(bulk.data.data.summary.failedCount, 1);
  assert.equal(bulk.data.data.copied[0].sourceProductId, product.id);
  ids.products.push(bulk.data.data.copied[0].productId);

  const bulkAudit = await prisma.auditLog.findFirst({
    where: {
      actorAccountId: admin.id,
      action: 'ADMIN_PRODUCTS_BULK_COPIED',
      entityLabelSnapshot: 'Bulk copy (2)',
    },
    orderBy: { createdAt: 'desc' },
  });
  assert.ok(bulkAudit);
  assert.equal(bulkAudit.newData.copiedCount, 1);
  assert.equal(bulkAudit.newData.failedCount, 1);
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
    const images = ids.products.length
      ? await prisma.productImage.findMany({
          where: { productId: { in: ids.products } },
          select: { id: true, imageUrl: true, pendingImageUrl: true },
        })
      : [];
    if (ids.products.length) {
      await prisma.auditLog.deleteMany({
        where: {
          OR: [
            { entityId: { in: ids.products } },
            { actorAccountId: ids.account, action: 'ADMIN_PRODUCTS_BULK_COPIED' },
          ],
        },
      });
      await prisma.product.deleteMany({ where: { id: { in: ids.products } } });
    }
    if (images.length) {
      await cleanupDeletedProductImages(images.map((image) => ({
        productImageId: image.id,
        imageUrl: image.imageUrl,
        pendingImageUrl: image.pendingImageUrl,
      })));
    }
    if (ids.category) await prisma.category.deleteMany({ where: { id: ids.category } });
    if (ids.team) await prisma.team.deleteMany({ where: { id: ids.team } });
    if (ids.account) await prisma.account.deleteMany({ where: { id: ids.account } });
  } finally {
    await closeSessionPool();
    await prisma.$disconnect();
  }
});
