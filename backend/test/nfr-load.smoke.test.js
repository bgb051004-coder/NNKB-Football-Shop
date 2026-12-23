import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import test, { after } from 'node:test';
import { loadDevelopmentEnvironment } from '../src/config/development-environment.js';

loadDevelopmentEnvironment();
const [{ default: app }, { default: prisma }, { closeSessionPool, querySessionStore }] = await Promise.all([
  import('../src/app.js'),
  import('../src/config/prisma.js'),
  import('../src/config/session.js'),
]);
const origin = process.env.FRONTEND_URL || 'http://localhost:5173';
const adminEmail = process.env.NNKB_E2E_ADMIN_EMAIL || 'admin@nnkb.test';
const ids = { sessions: [] };
let server;
let baseUrl;

async function createAdminSession(accountId) {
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
  return 'nnkb.sid=' + encodeURIComponent('s:' + sid + '.' + signature);
}

async function measureRequests(paths, { cookie } = {}) {
  const startedAt = performance.now();
  const results = await Promise.all(paths.map(async (path) => {
    const requestStartedAt = performance.now();
    const response = await fetch(baseUrl + path, {
      headers: {
        Origin: origin,
        ...(cookie ? { Cookie: cookie } : {}),
      },
    });
    const durationMs = performance.now() - requestStartedAt;
    const body = await response.text();
    return { status: response.status, durationMs, body };
  }));
  return {
    elapsedMs: performance.now() - startedAt,
    maxRequestMs: Math.max(...results.map((result) => result.durationMs)),
    results,
  };
}

test('NFR load smoke: 20 simulated users, 10 concurrent requests and Admin Dashboard latency', async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = 'http://127.0.0.1:' + server.address().port;

  const publicPaths = Array.from({ length: 20 }, () => '/api/v1/products?page=1&limit=10');
  const twentyUsers = await measureRequests(publicPaths);
  assert.ok(
    twentyUsers.results.every((result) => result.status === 200),
    'All 20 concurrent public product requests must succeed.'
  );
  assert.ok(
    twentyUsers.maxRequestMs <= 2000,
    `Public API max latency ${twentyUsers.maxRequestMs.toFixed(1)}ms exceeded 2 seconds.`
  );

  const tenRequests = await measureRequests(
    Array.from({ length: 10 }, (_, index) => (
      index % 2 === 0
        ? '/api/v1/products?page=1&limit=10'
        : '/api/v1/categories'
    ))
  );
  assert.ok(
    tenRequests.results.every((result) => result.status === 200),
    'All 10 concurrent ordinary API requests must succeed.'
  );
  assert.ok(
    tenRequests.maxRequestMs <= 2000,
    `Ordinary API max latency ${tenRequests.maxRequestMs.toFixed(1)}ms exceeded 2 seconds.`
  );

  const admin = await prisma.account.findFirst({
    where: { email: { equals: adminEmail, mode: 'insensitive' }, role: 'ADMIN', status: 'ACTIVE' },
    select: { id: true },
  });
  assert.ok(admin, 'Provision the Development Admin account before running NFR load smoke.');
  const cookie = await createAdminSession(admin.id);
  const dashboard = await measureRequests(['/api/v1/admin/dashboard'], { cookie });
  assert.equal(dashboard.results[0].status, 200, dashboard.results[0].body);
  assert.ok(
    dashboard.maxRequestMs <= 3000,
    `Admin Dashboard latency ${dashboard.maxRequestMs.toFixed(1)}ms exceeded 3 seconds.`
  );

  console.log(JSON.stringify({
    nfr: 'NFR-AC-01..03',
    concurrentUsers: 20,
    concurrentOrdinaryRequests: 10,
    publicApiMaxMs: Number(twentyUsers.maxRequestMs.toFixed(1)),
    tenRequestMaxMs: Number(tenRequests.maxRequestMs.toFixed(1)),
    dashboardMaxMs: Number(dashboard.maxRequestMs.toFixed(1)),
    environment: 'local Development DB',
  }));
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
  } finally {
    await closeSessionPool();
    await prisma.$disconnect();
  }
});
