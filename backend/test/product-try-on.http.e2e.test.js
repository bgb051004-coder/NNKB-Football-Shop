import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { access, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';
import sharp from 'sharp';

import { loadDevelopmentEnvironment } from '../src/config/development-environment.js';

loadDevelopmentEnvironment();

const [{ default: app }, { default: prisma }, { closeSessionPool, querySessionStore }, { cleanupDeletedProductImages }, { deleteTryOnImage }] = await Promise.all([
  import('../src/app.js'),
  import('../src/config/prisma.js'),
  import('../src/config/session.js'),
  import('../src/services/product-image-embedding.runtime.js'),
  import('../src/services/image-storage.service.js'),
]);

const suffix = randomUUID();
const anchors = { leftShoulder: { x: 78, y: 12 }, rightShoulder: { x: 22, y: 12.5 }, hem: { x: 50, y: 95 } };
const jpeg = await readFile(new URL('../scripts/fixtures/test-shirt.jpg', import.meta.url));
let server;
let baseUrl;
let session;
let adminId;
let categoryId;
let teamId;
let productId;

// A shirt-sized block on a transparent canvas, or a fully opaque canvas.
const png = (width, height, { opaque = false, alpha = true } = {}) => sharp({
  create: { width, height, channels: alpha ? 4 : 3, background: opaque || !alpha ? '#335577' : { r: 0, g: 0, b: 0, alpha: 0 } },
}).composite([{ input: { create: { width: 100, height: 100, channels: 4, background: '#335577' } } }]).png().toBuffer()
  .then((buffer) => (alpha ? buffer : sharp(buffer).removeAlpha().png().toBuffer()));

async function send(path, { fields = {}, tryOn, images = [], method = 'PATCH', auth = true } = {}) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.set(key, typeof value === 'string' ? value : JSON.stringify(value));
  if (tryOn) form.append('tryOnImage', new Blob([tryOn.buffer], { type: tryOn.type ?? 'image/png' }), tryOn.name ?? 'shirt.png');
  for (const image of images) form.append('images', new Blob([image], { type: 'image/jpeg' }), 'photo.jpg');
  const response = await fetch(`${baseUrl}/api/v1/admin/products${path}`, {
    method,
    headers: {
      Origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      ...(auth ? { Cookie: session.cookie, 'X-CSRF-Token': session.csrfToken } : {}),
    },
    body: form,
  });
  return { status: response.status, body: await response.json() };
}
const patch = (options) => send(`/${productId}`, options);
const publicGet = async (path) => (await (await fetch(`${baseUrl}/api/v1/products${path}`)).json()).data;
const publicProduct = async () => (await publicGet(`/${productId}`)).product;
const storedFile = (imageUrl) => fileURLToPath(new URL(`../storage/products/${imageUrl.split('/').pop()}`, import.meta.url));

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  adminId = (await prisma.account.create({
    data: { fullName: 'Try-on Admin', email: `try-on-${suffix}@example.test`, passwordHash: 'not-used', role: 'ADMIN', status: 'ACTIVE' },
  })).id;
  const sid = randomUUID();
  const csrfToken = randomUUID();
  const expires = new Date(Date.now() + 600_000);
  await querySessionStore('INSERT INTO public.user_sessions (sid, sess, expire) VALUES ($1, $2::json, $3)', [sid, JSON.stringify({
    cookie: { originalMaxAge: 600_000, expires: expires.toISOString(), secure: false, httpOnly: true, path: '/', sameSite: 'lax' }, accountId: adminId, csrfToken,
  }), expires]);
  const signature = createHmac('sha256', process.env.SESSION_SECRET).update(sid).digest('base64').replace(/=+$/, '');
  session = { sid, csrfToken, cookie: `nnkb.sid=${encodeURIComponent(`s:${sid}.${signature}`)}` };
  categoryId = (await prisma.category.create({ data: { name: `Try-on ${suffix}`, normalizedName: `try-on-${suffix}`, status: 'ACTIVE' } })).id;
  teamId = (await prisma.team.create({ data: { name: `Try-on ${suffix}`, normalizedName: `try-on-${suffix}`, status: 'ACTIVE' } })).id;
  productId = (await prisma.product.create({
    data: {
      name: `Try-on shirt ${suffix}`, categoryId, teamId, shirtType: 'HOME', price: 250000, status: 'ACTIVE',
      images: { create: { imageUrl: `/uploads/products/${randomUUID()}.jpg`, isPrimary: true, embeddingStatus: 'SUCCESS' } },
    },
  })).id;
});

test('invalid try-on images are rejected with a clear code and nothing is stored', async () => {
  const cases = [
    ['TRY_ON_IMAGE_NOT_PNG', { buffer: jpeg, type: 'image/jpeg', name: 'shirt.jpg' }],
    ['INVALID_IMAGE_SIGNATURE', { buffer: jpeg }],
    ['TRY_ON_IMAGE_TOO_SMALL', { buffer: await png(500, 799) }],
    ['TRY_ON_IMAGE_NOT_TRANSPARENT', { buffer: await png(700, 900, { opaque: true }) }],
    ['TRY_ON_IMAGE_NOT_TRANSPARENT', { buffer: await png(700, 900, { alpha: false }) }],
  ];
  for (const [code, tryOn] of cases) {
    const { status, body } = await patch({ tryOn });
    assert.ok(status === 422 || status === 400, `${code}: ${status}`);
    assert.equal(body.error.code, code);
  }
  assert.equal((await prisma.product.findUnique({ where: { id: productId } })).tryOnImageUrl, null);
});

test('try-on needs an image and three valid points before it can be enabled', async () => {
  assert.equal((await patch({ fields: { tryOnEnabled: 'true' } })).body.error.code, 'TRY_ON_INCOMPLETE');
  assert.equal((await patch({ fields: { tryOnAnchors: anchors } })).body.error.code, 'TRY_ON_INCOMPLETE');
  const buffer = await png(640, 800);
  assert.equal((await patch({ tryOn: { buffer }, fields: { tryOnEnabled: 'true' } })).body.error.code, 'TRY_ON_INCOMPLETE');
  for (const bad of [
    { ...anchors, hem: { x: 50, y: 101 } },
    { ...anchors, hem: { x: 50, y: 5 } },
    { leftShoulder: anchors.leftShoulder, rightShoulder: anchors.rightShoulder },
    { ...anchors, leftShoulder: anchors.rightShoulder, rightShoulder: anchors.leftShoulder },
  ]) {
    assert.equal((await patch({ tryOn: { buffer }, fields: { tryOnAnchors: bad } })).body.error.code, 'TRY_ON_FIELDS_INVALID');
  }
});

test('the public API exposes try-on only while the flag is on', async () => {
  const saved = await patch({ tryOn: { buffer: await png(640, 800) }, fields: { tryOnAnchors: anchors } });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  const { tryOnImageUrl, tryOnEnabled } = saved.body.data.product;
  assert.match(tryOnImageUrl, /^\/uploads\/products\/.+\.png$/);
  assert.equal(tryOnEnabled, false);
  assert.equal(saved.body.data.images.length, 1);

  const hidden = await publicProduct();
  assert.equal(hidden.tryOn, null);
  assert.ok(!JSON.stringify(hidden).includes(tryOnImageUrl));
  assert.ok(!(await publicGet('?tryOn=true&limit=100')).items.some(({ id }) => id === productId));

  assert.equal((await patch({ fields: { tryOnEnabled: 'true' } })).status, 200);
  const shown = await publicProduct();
  assert.deepEqual(shown.tryOn, { imageUrl: tryOnImageUrl, anchors });
  assert.ok(!Object.keys(shown).some((key) => /^tryOn./.test(key)));
  const listed = (await publicGet('?tryOn=true&limit=100')).items.find(({ id }) => id === productId);
  assert.deepEqual(listed.tryOn, shown.tryOn);

  // Changing another field keeps try-on as it is.
  assert.equal((await patch({ fields: { price: '260000' } })).status, 200);
  assert.deepEqual((await publicProduct()).tryOn, shown.tryOn);

  // A new image turns try-on off until its own points are set, and the old file is removed.
  const replaced = await patch({ tryOn: { buffer: await png(800, 800) } });
  assert.equal(replaced.body.data.product.tryOnEnabled, false);
  assert.equal(replaced.body.data.product.tryOnAnchors, null);
  await assert.rejects(access(storedFile(tryOnImageUrl)));
  assert.equal((await publicProduct()).tryOn, null);

  const removed = await patch({ fields: { removeTryOnImage: 'true' } });
  assert.equal(removed.body.data.product.tryOnImageUrl, null);
  await assert.rejects(access(storedFile(replaced.body.data.product.tryOnImageUrl)));
});

test('a new product can be created with try-on already on', async () => {
  const { status, body } = await send('', {
    method: 'POST', images: [jpeg], tryOn: { buffer: await png(640, 800) },
    fields: { name: `Try-on created ${suffix}`, categoryId, teamId, shirtType: 'AWAY', price: '300000', variants: [{ size: 'M', stockQuantity: 0 }], tryOnAnchors: anchors, tryOnEnabled: 'true' },
  });
  assert.equal(status, 201, JSON.stringify(body));
  assert.equal(body.data.product.tryOnEnabled, true);
  assert.deepEqual(body.data.product.tryOnAnchors, anchors);
  assert.equal(body.data.images.length, 1);
});

test('visitors cannot upload a try-on image', async () => {
  const { status } = await patch({ auth: false, tryOn: { buffer: await png(640, 800) } });
  assert.ok(status === 401 || status === 403, String(status));
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  if (session) await querySessionStore('DELETE FROM public.user_sessions WHERE sid = $1', [session.sid]);
  if (categoryId) {
    const products = await prisma.product.findMany({ where: { categoryId }, include: { images: true } });
    for (const product of products) {
      if (product.tryOnImageUrl) await deleteTryOnImage(product.tryOnImageUrl);
      await cleanupDeletedProductImages(product.images.map((image) => ({ productImageId: image.id, imageUrl: image.imageUrl, pendingImageUrl: image.pendingImageUrl })));
      await prisma.product.delete({ where: { id: product.id } });
    }
    await prisma.category.delete({ where: { id: categoryId } });
  }
  if (teamId) await prisma.team.delete({ where: { id: teamId } });
  if (adminId) {
    await prisma.auditLog.deleteMany({ where: { actorAccountId: adminId } });
    await prisma.account.delete({ where: { id: adminId } });
  }
  await closeSessionPool();
  await prisma.$disconnect();
});
