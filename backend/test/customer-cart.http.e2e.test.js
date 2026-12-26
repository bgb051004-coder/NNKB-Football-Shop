import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import test, { after } from 'node:test';
import { loadDevelopmentEnvironment } from '../src/config/development-environment.js';

loadDevelopmentEnvironment();
const [{ default: app }, { default: prisma }, { closeSessionPool, querySessionStore }] = await Promise.all([
  import('../src/app.js'), import('../src/config/prisma.js'), import('../src/config/session.js'),
]);
const suffix = randomUUID();
const origin = process.env.FRONTEND_URL || 'http://localhost:5173';
const ids = {};
let server;
let baseUrl;

async function makeSession(accountId) {
  const sid = randomUUID();
  const csrfToken = randomUUID();
  const expire = new Date(Date.now() + 3600000);
  const sess = { cookie: { originalMaxAge: 3600000, expires: expire.toISOString(), secure: false, httpOnly: true, path: '/', sameSite: 'lax' }, accountId, csrfToken };
  await querySessionStore('INSERT INTO public.user_sessions (sid, sess, expire) VALUES ($1, $2::json, $3)', [sid, JSON.stringify(sess), expire]);
  ids.sessions ??= [];
  ids.sessions.push(sid);
  const signature = createHmac('sha256', process.env.SESSION_SECRET).update(sid).digest('base64').replace(/=+$/, '');
  return { cookie: 'nnkb.sid=' + encodeURIComponent('s:' + sid + '.' + signature), csrfToken };
}

async function request(session, path, { method = 'GET', body, key } = {}) {
  const headers = { Origin: origin };
  if (session) headers.Cookie = session.cookie;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET') headers['X-CSRF-Token'] = session?.csrfToken ?? '';
  if (key) headers['Idempotency-Key'] = key;
  const response = await fetch(baseUrl + path, { method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  const raw = await response.text();
  return { response, data: raw ? JSON.parse(raw) : null };
}

test('customer cart APIs enforce session ownership, preserve stock warnings and sync idempotently', async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
  baseUrl = 'http://127.0.0.1:' + server.address().port;

  const account = await prisma.account.create({ data: { fullName: 'Cart test', email: 'cart-' + suffix + '@example.test', passwordHash: 'unused', role: 'CUSTOMER', status: 'ACTIVE' }, select: { id: true } });
  ids.account = account.id;
  const session = await makeSession(account.id);
  const category = await prisma.category.create({ data: { name: 'Cart ' + suffix, normalizedName: 'cart-' + suffix, status: 'ACTIVE' }, select: { id: true } });
  ids.category = category.id;
  const team = await prisma.team.create({ data: { name: 'Cart ' + suffix, normalizedName: 'cart-team-' + suffix, status: 'ACTIVE' }, select: { id: true } });
  ids.team = team.id;
  const product = await prisma.product.create({ data: { name: 'Cart ' + suffix, categoryId: category.id, teamId: team.id, shirtType: 'HOME', price: 120000, status: 'ACTIVE', variants: { create: { size: 'M', stockQuantity: 2, status: 'ACTIVE' } }, images: { create: { imageUrl: '/uploads/cart-test.webp', isPrimary: true, displayOrder: 0, embeddingStatus: 'PENDING' } } }, select: { id: true, variants: { select: { id: true } } } });
  ids.product = product.id;
  ids.variant = product.variants[0].id;

  let result = await request(null, '/api/v1/cart');
  assert.equal(result.response.status, 401);

  result = await request(session, '/api/v1/cart');
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.deepEqual(result.data.data.items, []);

  result = await request(session, '/api/v1/cart/items', { method: 'POST', body: { variantId: ids.variant, quantity: 3 } });
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.items[0].imageUrl, '/uploads/cart-test.webp');
  assert.equal(result.data.data.items[0].canCheckout, false);
  assert.equal(result.data.data.items[0].warningCode, 'INSUFFICIENT_STOCK');
  assert.equal(typeof result.data.data.items[0].cartItemUpdatedAt, 'string');
  assert.ok(Number.isFinite(Date.parse(result.data.data.items[0].cartItemUpdatedAt)));

  const cartItemId = result.data.data.items[0].cartItemId;
  result = await request(session, '/api/v1/cart/items/' + cartItemId, { method: 'PATCH', body: { quantity: 2 } });
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.items[0].canCheckout, true);

  const syncBody = { items: [{ variantId: ids.variant, quantity: 1 }] };
  result = await request(session, '/api/v1/cart/sync', { method: 'POST', body: syncBody, key: 'cart-sync-' + suffix });
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.items[0].quantity, 3);

  const replay = await request(session, '/api/v1/cart/sync', { method: 'POST', body: syncBody, key: 'cart-sync-' + suffix });
  assert.equal(replay.response.status, 200);
  assert.equal(replay.data.data.items[0].quantity, 3);

  const conflict = await request(session, '/api/v1/cart/sync', { method: 'POST', body: { items: [{ variantId: ids.variant, quantity: 2 }] }, key: 'cart-sync-' + suffix });
  assert.equal(conflict.response.status, 409);

  result = await request(session, '/api/v1/cart/items/' + cartItemId, { method: 'DELETE' });
  assert.equal(result.response.status, 204);
  result = await request(session, '/api/v1/cart', { method: 'DELETE' });
  assert.equal(result.response.status, 204);
  result = await request(session, '/api/v1/cart');
  assert.equal(result.response.status, 200);
  assert.deepEqual(result.data.data.items, []);
});

after(async () => {
  try {
    if (server) await new Promise((resolve) => { server.close(resolve); server.closeAllConnections?.(); });
    if (ids.sessions?.length) await querySessionStore('DELETE FROM public.user_sessions WHERE sid = ANY($1::text[])', [ids.sessions]);
    await prisma.$transaction(async (tx) => {
      if (ids.account) {
        await tx.cartSyncRequest.deleteMany({ where: { customerId: ids.account } });
        await tx.cart.deleteMany({ where: { customerId: ids.account } });
      }
      if (ids.product) await tx.product.deleteMany({ where: { id: ids.product } });
      if (ids.category) await tx.category.deleteMany({ where: { id: ids.category } });
      if (ids.team) await tx.team.deleteMany({ where: { id: ids.team } });
      if (ids.account) await tx.account.deleteMany({ where: { id: ids.account } });
    });
  } finally {
    await closeSessionPool();
    await prisma.$disconnect();
  }
});
