import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { createHmac, randomUUID } from 'node:crypto';
import test, { after } from 'node:test';
import { loadDevelopmentEnvironment } from '../src/config/development-environment.js';

loadDevelopmentEnvironment();
const [{ default: app }, { default: prisma }, { closeSessionPool, querySessionStore }] = await Promise.all([
  import('../src/app.js'),
  import('../src/config/prisma.js'),
  import('../src/config/session.js'),
]);
const suffix = randomUUID();
const origin = process.env.FRONTEND_URL || 'http://localhost:5173';
const ids = { sessions: [] };
let server;
let baseUrl;

async function makeSession(accountId) {
  const sid = randomUUID();
  const csrfToken = randomUUID();
  const expire = new Date(Date.now() + 3600000);
  const sess = {
    cookie: { originalMaxAge: 3600000, expires: expire.toISOString(), secure: false, httpOnly: true, path: '/', sameSite: 'lax' },
    accountId,
    csrfToken,
  };
  await querySessionStore(
    'INSERT INTO public.user_sessions (sid, sess, expire) VALUES ($1, $2::json, $3)',
    [sid, JSON.stringify(sess), expire]
  );
  ids.sessions.push(sid);
  const signature = createHmac('sha256', process.env.SESSION_SECRET)
    .update(sid).digest('base64').replace(/=+$/, '');
  return { cookie: 'nnkb.sid=' + encodeURIComponent('s:' + sid + '.' + signature), csrfToken };
}

async function request(session, path, { method = 'GET', body, csrf = true } = {}) {
  const headers = { Origin: origin };
  if (session) headers.Cookie = session.cookie;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET' && csrf) headers['X-CSRF-Token'] = session?.csrfToken ?? '';
  const response = await fetch(baseUrl + path, {
    method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const raw = await response.text();
  return { response, data: raw ? JSON.parse(raw) : null };
}

test('Coupon public, customer validation and admin management APIs enforce access, CSRF and lifecycle rules', async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = 'http://127.0.0.1:' + server.address().port;

  const admin = await prisma.account.create({
    data: {
      fullName: 'Coupon E2E Admin', email: 'coupon-admin-' + suffix + '@example.test',
      passwordHash: await bcrypt.hash('AdminPassword123', 4), role: 'ADMIN', status: 'ACTIVE',
    }, select: { id: true },
  });
  ids.admin = admin.id;
  const customer = await prisma.account.create({
    data: {
      fullName: 'Coupon E2E Customer', email: 'coupon-customer-' + suffix + '@example.test',
      passwordHash: await bcrypt.hash('CustomerPassword123', 4), role: 'CUSTOMER', status: 'ACTIVE',
    }, select: { id: true },
  });
  ids.customer = customer.id;
  const adminSession = await makeSession(admin.id);
  const customerSession = await makeSession(customer.id);

  let result = await request(null, '/api/v1/coupons');
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.ok(Array.isArray(result.data.data.items));

  result = await request(null, '/api/v1/admin/coupons');
  assert.equal(result.response.status, 401);
  result = await request(customerSession, '/api/v1/admin/coupons');
  assert.equal(result.response.status, 403);
  result = await request(null, '/api/v1/coupons/validate', { method: 'POST', body: { code: 'MISSING' } });
  assert.equal(result.response.status, 401);

  const payload = {
    code: 'E2E_' + suffix.replaceAll('-', '').slice(0, 16),
    description: 'Coupon HTTP E2E',
    discountType: 'PERCENTAGE',
    discountValue: 10,
    minOrderAmount: 0,
    maxDiscountAmount: 50000,
    startAt: new Date(Date.now() - 3600000).toISOString(),
    endAt: new Date(Date.now() + 86400000).toISOString(),
    usageLimit: 10,
  };

  ids.couponCode = payload.code;
  result = await request(adminSession, '/api/v1/admin/coupons', {
    method: 'POST', body: payload, csrf: false,
  });
  assert.equal(result.response.status, 403);

  result = await request(adminSession, '/api/v1/admin/coupons', { method: 'POST', body: payload });
  assert.equal(result.response.status, 201, JSON.stringify(result.data));
  const coupon = result.data.data.coupon;
  ids.coupon = coupon.id;
  assert.equal(coupon.code, payload.code.toUpperCase());
  assert.equal(coupon.usedCount, 0);
  assert.equal(coupon.discountValue, '10');

  result = await request(adminSession, '/api/v1/admin/coupons?keyword=' + payload.code);
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.items.length, 1);
  assert.equal(result.data.data.items[0].id, coupon.id);

  result = await request(adminSession, '/api/v1/admin/coupons/' + coupon.id);
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.coupon.id, coupon.id);

  result = await request(null, '/api/v1/coupons');
  assert.equal(result.response.status, 200);
  assert.ok(result.data.data.items.some((item) => item.id === coupon.id));

  result = await request(customerSession, '/api/v1/coupons/validate', {
    method: 'POST', body: { code: payload.code }, csrf: false,
  });
  assert.equal(result.response.status, 403);

  result = await request(customerSession, '/api/v1/coupons/validate', {
    method: 'POST', body: { code: payload.code },
  });
  assert.equal(result.response.status, 422);
  assert.equal(result.data.error.code, 'CART_EMPTY');

  const category = await prisma.category.create({
    data: { name: 'Coupon E2E ' + suffix, normalizedName: 'coupon-e2e-' + suffix, status: 'ACTIVE' },
    select: { id: true },
  });
  ids.category = category.id;
  const team = await prisma.team.create({
    data: { name: 'Coupon E2E ' + suffix, normalizedName: 'coupon-team-e2e-' + suffix, status: 'ACTIVE' },
    select: { id: true },
  });
  ids.team = team.id;
  const product = await prisma.product.create({
    data: {
      name: 'Coupon selection ' + suffix, categoryId: category.id, teamId: team.id,
      shirtType: 'HOME', price: 100000, status: 'ACTIVE',
      variants: { create: [
        { size: 'S', stockQuantity: 5, status: 'ACTIVE' },
        { size: 'M', stockQuantity: 5, status: 'ACTIVE' },
      ] },
    },
    select: { id: true, variants: { select: { id: true, size: true } } },
  });
  ids.product = product.id;
  const cart = await prisma.cart.create({
    data: {
      customerId: customer.id,
      items: { create: product.variants.map((variant) => ({ variantId: variant.id, quantity: variant.size === 'S' ? 1 : 2 })) },
    },
    include: { items: true },
  });
  const selectedCartItem = cart.items.find((item) => item.variantId === product.variants.find((variant) => variant.size === 'S').id);
  result = await request(customerSession, '/api/v1/coupons/validate', {
    method: 'POST', body: { code: payload.code, cartItemIds: [selectedCartItem.id] },
  });
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.subtotal, '100000');
  assert.equal(result.data.data.coupon.discountAmount, '10000');

  result = await request(customerSession, '/api/v1/coupons/validate', {
    method: 'POST', body: { code: payload.code, cartItemIds: [randomUUID()] },
  });
  assert.equal(result.response.status, 422);
  assert.equal(result.data.error.code, 'CART_SELECTION_INVALID');

  result = await request(adminSession, '/api/v1/admin/coupons/' + coupon.id, {
    method: 'PATCH', body: { description: 'Updated by HTTP E2E' },
  });
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.coupon.description, 'Updated by HTTP E2E');

  result = await request(adminSession, '/api/v1/admin/coupons/' + coupon.id + '/status', {
    method: 'PATCH', body: { status: 'INACTIVE' },
  });
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.coupon.status, 'INACTIVE');

  result = await request(null, '/api/v1/coupons');
  assert.equal(result.response.status, 200);
  assert.equal(result.data.data.items.some((item) => item.id === coupon.id), false);

  result = await request(adminSession, '/api/v1/admin/coupons/' + coupon.id + '/status', {
    method: 'PATCH', body: { status: 'ACTIVE' },
  });
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.coupon.status, 'ACTIVE');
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
      await querySessionStore('DELETE FROM public.user_sessions WHERE sid = ANY($1::text[])', [ids.sessions]);
    }
    if (ids.coupon || ids.couponCode) await prisma.coupon.deleteMany({ where: ids.coupon ? { id: ids.coupon } : { code: ids.couponCode } });
    if (ids.customer) await prisma.cartItem.deleteMany({ where: { cart: { customerId: ids.customer } } });
    if (ids.product) await prisma.product.deleteMany({ where: { id: ids.product } });
    if (ids.category) await prisma.category.deleteMany({ where: { id: ids.category } });
    if (ids.team) await prisma.team.deleteMany({ where: { id: ids.team } });
    if (ids.customer) await prisma.account.deleteMany({ where: { id: ids.customer } });
    if (ids.admin) await prisma.account.deleteMany({ where: { id: ids.admin } });
  } finally {
    await closeSessionPool();
    await prisma.$disconnect();
  }
});
