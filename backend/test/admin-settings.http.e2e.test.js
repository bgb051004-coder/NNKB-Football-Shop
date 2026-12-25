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
const configKeys = ['shipping_fee', 'low_stock_threshold', 'store_announcement'];
const ids = { sessions: [] };
let configSnapshot;
let server;
let baseUrl;

async function makeSession(accountId) {
  const sid = randomUUID();
  const csrfToken = randomUUID();
  const expire = new Date(Date.now() + 3600000);
  const sess = {
    cookie: {
      originalMaxAge: 3600000,
      expires: expire.toISOString(),
      secure: false,
      httpOnly: true,
      path: '/',
      sameSite: 'lax',
    },
    accountId,
    csrfToken,
  };
  await querySessionStore(
    'INSERT INTO public.user_sessions (sid, sess, expire) VALUES ($1, $2::json, $3)',
    [sid, JSON.stringify(sess), expire]
  );
  ids.sessions.push(sid);
  const signature = createHmac('sha256', process.env.SESSION_SECRET)
    .update(sid)
    .digest('base64')
    .replace(/=+$/, '');
  return {
    cookie: 'nnkb.sid=' + encodeURIComponent('s:' + sid + '.' + signature),
    csrfToken,
  };
}

async function request(session, path, { method = 'GET', body, csrf = true } = {}) {
  const headers = { Origin: origin };
  if (session) headers.Cookie = session.cookie;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET') {
    if (csrf && session) headers['X-CSRF-Token'] = session.csrfToken;
    else if (!csrf) headers['X-CSRF-Token'] = 'invalid-token';
  }
  const response = await fetch(baseUrl + path, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const raw = await response.text();
  return { response, data: raw ? JSON.parse(raw) : null };
}

test('Admin settings reads and updates shipping fee and low-stock threshold with idempotent audit behavior', async () => {
  configSnapshot = await prisma.systemConfiguration.findMany({
    where: { configKey: { in: configKeys } },
  });

  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = 'http://127.0.0.1:' + server.address().port;

  const [admin, customer] = await Promise.all([
    prisma.account.create({
      data: {
        fullName: 'Admin settings test',
        email: 'admin-settings-' + suffix + '@example.test',
        passwordHash: await bcrypt.hash('AdminPassword123', 4),
        role: 'ADMIN',
        status: 'ACTIVE',
      },
      select: { id: true },
    }),
    prisma.account.create({
      data: {
        fullName: 'Customer settings test',
        email: 'customer-settings-' + suffix + '@example.test',
        passwordHash: await bcrypt.hash('CustomerPassword123', 4),
        role: 'CUSTOMER',
        status: 'ACTIVE',
      },
      select: { id: true },
    }),
  ]);
  ids.accounts = [admin.id, customer.id];

  const adminSession = await makeSession(admin.id);
  const customerSession = await makeSession(customer.id);

  let result = await request(null, '/api/v1/admin/settings');
  assert.equal(result.response.status, 401);

  result = await request(customerSession, '/api/v1/admin/settings');
  assert.equal(result.response.status, 403);

  result = await request(adminSession, '/api/v1/admin/settings');
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(
    result.data.data.settings.lowStockThreshold,
    configSnapshot.find((item) => item.configKey === 'low_stock_threshold')?.configValue ?? 5
  );

  const nextShippingFee = 40000 + Number.parseInt(suffix.replaceAll('-', '').slice(0, 4), 16);
  const nextThreshold = 17;
  result = await request(adminSession, '/api/v1/admin/settings', {
    method: 'PATCH',
    body: {
      shippingFee: nextShippingFee,
      lowStockThreshold: nextThreshold,
    },
  });
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.deepEqual(result.data.data.settings, {
    shippingFee: nextShippingFee,
    lowStockThreshold: nextThreshold,
  });
  assert.equal(result.data.data.changed, true);
  assert.deepEqual(result.data.data.changedKeys.sort(), ['lowStockThreshold', 'shippingFee']);

  const auditCount = await prisma.auditLog.count({
    where: { actorAccountId: admin.id, action: 'ADMIN_SETTINGS_UPDATED' },
  });
  assert.equal(auditCount, 1);

  result = await request(adminSession, '/api/v1/admin/settings', {
    method: 'PATCH',
    body: {
      shippingFee: nextShippingFee,
      lowStockThreshold: nextThreshold,
    },
  });
  assert.equal(result.response.status, 200);
  assert.equal(result.data.data.changed, false);
  assert.deepEqual(result.data.data.changedKeys, []);
  assert.equal(await prisma.auditLog.count({
    where: { actorAccountId: admin.id, action: 'ADMIN_SETTINGS_UPDATED' },
  }), auditCount);

  result = await request(adminSession, '/api/v1/admin/settings', {
    method: 'PATCH',
    csrf: false,
    body: { shippingFee: 1000 },
  });
  assert.equal(result.response.status, 403);

  result = await request(adminSession, '/api/v1/admin/settings', {
    method: 'PATCH',
    body: { shippingFee: -1 },
  });
  assert.equal(result.response.status, 422);

  result = await request(adminSession, '/api/v1/admin/settings', {
    method: 'PATCH',
    body: { lowStockThreshold: 1.5 },
  });
  assert.equal(result.response.status, 422);

  const announcementPath = '/api/v1/admin/settings/announcement';
  assert.equal((await request(null, announcementPath)).response.status, 401);
  assert.equal((await request(customerSession, announcementPath, { method: 'PUT', body: { enabled: true, text: 'x' } })).response.status, 403);
  assert.equal((await request(adminSession, announcementPath, { method: 'PUT', csrf: false, body: { enabled: true, text: 'x' } })).response.status, 403);
  assert.equal((await request(adminSession, announcementPath, { method: 'PUT', body: { enabled: true, text: ' ' } })).response.status, 422);

  const text = 'Thong bao ' + suffix;
  const auditWhere = { actorAccountId: admin.id, action: 'ADMIN_SETTINGS_UPDATED', entityLabelSnapshot: 'Store announcement' };
  result = await request(adminSession, announcementPath, { method: 'PUT', body: { enabled: true, text } });
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.deepEqual(result.data.data, { announcement: { enabled: true, text }, changed: true });
  assert.deepEqual((await request(null, '/api/v1/announcement')).data.data, { announcement: { text } });

  result = await request(adminSession, announcementPath, { method: 'PUT', body: { enabled: true, text } });
  assert.equal(result.data.data.changed, false);
  assert.equal(await prisma.auditLog.count({ where: auditWhere }), 1);

  await request(adminSession, announcementPath, { method: 'PUT', body: { enabled: false, text } });
  assert.deepEqual((await request(null, '/api/v1/announcement')).data.data, { announcement: null });
  assert.deepEqual((await request(adminSession, announcementPath)).data.data, { announcement: { enabled: false, text } });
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
    if (configSnapshot) {
      for (const key of configKeys) {
        const previous = configSnapshot.find((item) => item.configKey === key);
        if (previous) {
          await prisma.systemConfiguration.update({
            where: { configKey: key },
            data: {
              configValue: previous.configValue,
              updatedByAdminId: previous.updatedByAdminId,
            },
          });
        } else {
          await prisma.systemConfiguration.deleteMany({ where: { configKey: key } });
        }
      }
    }
    if (ids.accounts?.length) {
      await prisma.auditLog.deleteMany({ where: { actorAccountId: { in: ids.accounts } } });
      await prisma.account.deleteMany({ where: { id: { in: ids.accounts } } });
    }
  } finally {
    await closeSessionPool();
    await prisma.$disconnect();
  }
});
