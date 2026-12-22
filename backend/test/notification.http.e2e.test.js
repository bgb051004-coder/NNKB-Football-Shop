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
const ids = { sessions: [], notifications: [] };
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

async function createNotification(accountId, role, type, isRead = false) {
  const notification = await prisma.notification.create({
    data: {
      recipientAccountId: accountId,
      recipientRole: role,
      type,
      title: 'Notification ' + type,
      content: 'Test content ' + type,
      isRead,
      readAt: isRead ? new Date() : null,
      eventKey: 'notification-e2e:' + suffix + ':' + randomUUID(),
    },
    select: { id: true },
  });
  ids.notifications.push(notification.id);
  return notification.id;
}

test('Notification APIs enforce account ownership, role, CSRF, filters, read lifecycle and partial bulk delete', async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = 'http://127.0.0.1:' + server.address().port;

  const [admin, customer, otherCustomer] = await Promise.all([
    prisma.account.create({
      data: {
        fullName: 'Notification Admin',
        email: 'notification-admin-' + suffix + '@example.test',
        passwordHash: await bcrypt.hash('AdminPassword123', 4),
        role: 'ADMIN',
        status: 'ACTIVE',
      },
      select: { id: true },
    }),
    prisma.account.create({
      data: {
        fullName: 'Notification Customer',
        email: 'notification-customer-' + suffix + '@example.test',
        passwordHash: await bcrypt.hash('CustomerPassword123', 4),
        role: 'CUSTOMER',
        status: 'ACTIVE',
      },
      select: { id: true },
    }),
    prisma.account.create({
      data: {
        fullName: 'Notification Other Customer',
        email: 'notification-other-' + suffix + '@example.test',
        passwordHash: await bcrypt.hash('CustomerPassword123', 4),
        role: 'CUSTOMER',
        status: 'ACTIVE',
      },
      select: { id: true },
    }),
  ]);
  ids.accounts = [admin.id, customer.id, otherCustomer.id];

  const adminSession = await makeSession(admin.id);
  const customerSession = await makeSession(customer.id);
  const otherSession = await makeSession(otherCustomer.id);

  const customerUnread = await createNotification(customer.id, 'CUSTOMER', 'ORDER_CREATED');
  const customerUnread2 = await createNotification(customer.id, 'CUSTOMER', 'ORDER_SHIPPED');
  const customerRead = await createNotification(customer.id, 'CUSTOMER', 'ACCOUNT_LOCKED', true);
  const otherUnread = await createNotification(otherCustomer.id, 'CUSTOMER', 'ORDER_CREATED');
  const adminUnread = await createNotification(admin.id, 'ADMIN', 'SYSTEM_ALERT');

  let result = await request(null, '/api/v1/customers/me/notifications');
  assert.equal(result.response.status, 401);

  result = await request(customerSession, '/api/v1/admin/notifications');
  assert.equal(result.response.status, 403);

  result = await request(adminSession, '/api/v1/customers/me/notifications');
  assert.equal(result.response.status, 403);

  result = await request(customerSession, '/api/v1/customers/me/notifications');
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.items.length, 3);
  assert.equal(result.data.data.unreadCount, 2);
  assert.equal(result.data.data.items.every((item) => item.isRead === false || item.isRead === true), true);

  result = await request(customerSession, '/api/v1/customers/me/notifications?type=ORDER');
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.pagination.totalItems, 2);

  result = await request(customerSession, '/api/v1/customers/me/notifications?type=ACCOUNT');
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.pagination.totalItems, 1);
  assert.equal(result.data.data.items[0].id, customerRead);

  result = await request(customerSession, '/api/v1/customers/me/notifications?type=ORDER_CREATED&isRead=false&page=1&limit=1');
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.items.length, 1);
  assert.equal(result.data.data.items[0].id, customerUnread);
  assert.equal(result.data.data.pagination.totalItems, 1);

  const stillUnread = await prisma.notification.findUnique({
    where: { id: customerUnread },
    select: { isRead: true, readAt: true },
  });
  assert.equal(stillUnread.isRead, false);
  assert.equal(stillUnread.readAt, null);

  result = await request(otherSession, '/api/v1/customers/me/notifications/' + customerUnread);
  assert.equal(result.response.status, 404);

  result = await request(customerSession, '/api/v1/customers/me/notifications/' + customerUnread + '/read', {
    method: 'PATCH',
    csrf: false,
  });
  assert.equal(result.response.status, 403);

  result = await request(customerSession, '/api/v1/customers/me/notifications/' + customerUnread);
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.notification.isRead, true);
  const readAt = result.data.data.notification.readAt;

  result = await request(customerSession, '/api/v1/customers/me/notifications/' + customerUnread + '/read', {
    method: 'PATCH',
  });
  assert.equal(result.response.status, 200);
  const repeatedRead = await prisma.notification.findUnique({
    where: { id: customerUnread },
    select: { readAt: true },
  });
  assert.equal(repeatedRead.readAt.toISOString(), new Date(readAt).toISOString());

  result = await request(customerSession, '/api/v1/customers/me/notifications/read-all', {
    method: 'PATCH',
  });
  assert.equal(result.response.status, 200);
  assert.equal(result.data.data.updatedCount, 1);

  result = await request(customerSession, '/api/v1/customers/me/notifications/bulk-delete', {
    method: 'POST',
    body: { notificationIds: [customerUnread2, otherUnread, randomUUID()] },
  });
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.deepEqual(result.data.data, { deletedCount: 1, notDeletedCount: 2 });

  result = await request(customerSession, '/api/v1/customers/me/notifications/' + customerRead, {
    method: 'DELETE',
  });
  assert.equal(result.response.status, 204);

  result = await request(adminSession, '/api/v1/admin/notifications');
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.items.length, 1);
  assert.equal(result.data.data.items[0].id, adminUnread);
  assert.equal(result.data.data.unreadCount, 1);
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
    if (ids.notifications.length) {
      await prisma.notification.deleteMany({ where: { id: { in: ids.notifications } } });
    }
    if (ids.accounts?.length) {
      await prisma.account.deleteMany({ where: { id: { in: ids.accounts } } });
    }
  } finally {
    await closeSessionPool();
    await prisma.$disconnect();
  }
});
