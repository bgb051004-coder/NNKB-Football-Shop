
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test, { after } from 'node:test';
import { loadDevelopmentEnvironment } from '../src/config/development-environment.js';

// Luôn nạp và xác minh Dev DB trước khi import app/Prisma.
loadDevelopmentEnvironment();

const [{ default: app }, { default: prisma }, { closeSessionPool }] =
  await Promise.all([
    import('../src/app.js'),
    import('../src/config/prisma.js'),
    import('../src/config/session.js'),
  ]);

const FRONTEND_ORIGIN = process.env.FRONTEND_URL || 'http://localhost:5173';
const ADMIN_EMAIL = process.env.NNKB_E2E_ADMIN_EMAIL || 'admin@nnkb.test';
const ADMIN_PASSWORD = process.env.NNKB_E2E_ADMIN_PASSWORD;

const suffix = randomUUID();
const createdIds = {
  categories: [],
  teams: [],
  seasons: [],
};

let server;
let baseUrl;
let cookie = '';
let csrfToken = '';

function updateCookie(response) {
  const cookies = response.headers.getSetCookie?.() ?? [];
  const sessionCookie = cookies.find((value) => value.startsWith('nnkb.sid='));

  if (sessionCookie) {
    cookie = sessionCookie.split(';', 1)[0];
  }
}

async function request(path, {
  method = 'GET',
  body,
  csrf = false,
  origin = FRONTEND_ORIGIN,
  authenticated = true,
} = {}) {
  const headers = {};

  if (origin) headers.Origin = origin;
  if (authenticated && cookie) headers.Cookie = cookie;

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (csrf) headers['X-CSRF-Token'] = csrfToken;

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  updateCookie(response);

  const text = await response.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  return { response, data };
}

async function refreshCsrfToken() {
  const { response, data } = await request('/api/v1/auth/csrf');

  assert.equal(response.status, 200, 'CSRF endpoint should return 200');
  assert.equal(data?.success, true);
  assert.equal(typeof data?.data?.csrfToken, 'string');

  csrfToken = data.data.csrfToken;
}

async function loginAdmin() {
  assert.ok(
    ADMIN_PASSWORD,
    'Set NNKB_E2E_ADMIN_PASSWORD before running this test.'
  );

  // Tạo session và CSRF token trước khi đăng nhập.
  await refreshCsrfToken();

  const { response, data } = await request('/api/v1/auth/login', {
    method: 'POST',
    csrf: true,
    body: {
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    },
  });

  assert.equal(response.status, 200, 'Admin login should succeed');
  assert.equal(data?.success, true);
  assert.equal(data?.data?.account?.role, 'ADMIN');

  // Login regenerate session ID, vì vậy phải lấy CSRF token mới.
  await refreshCsrfToken();

  const me = await request('/api/v1/auth/me');
  assert.equal(me.response.status, 200);
  assert.equal(me.data?.data?.account?.role, 'ADMIN');
}

async function assertSuccess(result, expectedStatus = 200) {
  assert.equal(result.response.status, expectedStatus, JSON.stringify(result.data));
  assert.equal(result.data?.success, true, JSON.stringify(result.data));
}

async function createCatalog(path, body, collection) {
  const result = await request(path, {
    method: 'POST',
    body,
    csrf: true,
  });

  await assertSuccess(result, 201);

  const entity = result.data?.data?.category
    ?? result.data?.data?.team
    ?? result.data?.data?.season;

  assert.ok(entity?.id, 'Create response should contain entity ID');
  createdIds[collection].push(entity.id);

  return entity;
}

async function updateStatus(path, status) {
  const result = await request(path, {
    method: 'PATCH',
    body: { status },
    csrf: true,
  });

  await assertSuccess(result);
}

test('Catalog Admin HTTP E2E: authentication, CSRF, CRUD and public routes', async () => {
  server = app.listen(0, '127.0.0.1');

  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });

  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;

  // Admin routes phải từ chối request chưa đăng nhập.
  const unauthorized = await request(
    '/api/v1/admin/categories',
    { authenticated: false, origin: null }
  );
  assert.equal(unauthorized.response.status, 401);

  await loginAdmin();

  // Kiểm tra CSRF: thiếu token phải bị từ chối.
  const missingCsrf = await request('/api/v1/admin/categories', {
    method: 'POST',
    body: { name: 'CLB' },
  });
  assert.equal(missingCsrf.response.status, 403);

  // Kiểm tra Origin không hợp lệ phải bị từ chối.
  const invalidOrigin = await request('/api/v1/admin/categories', {
    method: 'POST',
    body: { name: `HTTP Category ${suffix}` },
    csrf: true,
    origin: 'http://invalid.example',
  });
  assert.equal(invalidOrigin.response.status, 403);

  // CATEGORY
  let result = await request('/api/v1/admin/categories');
  await assertSuccess(result);

  const category = result.data.data.items.find(
    (item) => item.name === 'CLB'
  );

  assert.ok(category?.id, 'CLB category should already exist');

  result = await request(`/api/v1/admin/categories/${category.id}`);
  await assertSuccess(result);
  assert.equal(result.data.data.category.id, category.id);

  // Duplicate canonical category must be rejected.
  result = await request('/api/v1/admin/categories', {
    method: 'POST',
    body: {
      name: 'CLB',
      description: 'Catalog HTTP E2E',
    },
    csrf: true,
  });
  assert.equal(result.response.status, 409);
  assert.equal(result.data?.success, false);

  // Renaming CLB to the existing ĐTQG category must be rejected.
  result = await request(`/api/v1/admin/categories/${category.id}`, {
    method: 'PATCH',
    body: { name: 'ĐTQG' },
    csrf: true,
  });
  assert.equal(result.response.status, 409);
  assert.equal(result.data?.success, false);
     // Valid Category update using its existing canonical name.
  result = await request(`/api/v1/admin/categories/${category.id}`, {
    method: 'PATCH',
    body: { name: 'CLB' },
    csrf: true,
  });

  await assertSuccess(result);

  assert.equal(result.data.data.category.name, 'CLB');
  // TEAM
  const team = await createCatalog(
    '/api/v1/admin/teams',
    {
      name: `HTTP Team ${suffix}`,
      teamType: 'CLUB',
      description: 'Catalog HTTP E2E',
    },
    'teams'
  );

  result = await request(`/api/v1/admin/teams/${team.id}`);
  await assertSuccess(result);
  assert.equal(result.data.data.team.id, team.id);

  result = await request(`/api/v1/admin/teams/${team.id}`, {
    method: 'PATCH',
    body: { name: `HTTP Team Updated ${suffix}` },
    csrf: true,
  });
  await assertSuccess(result);
  assert.equal(
    result.data.data.team.name,
    `HTTP Team Updated ${suffix}`
  );

  await updateStatus(
    `/api/v1/admin/teams/${team.id}/status`,
    'INACTIVE'
  );

  await updateStatus(
    `/api/v1/admin/teams/${team.id}/status`,
    'ACTIVE'
  );

  // SEASON
  const season = await createCatalog(
    '/api/v1/admin/seasons',
    {
      seasonType: 'CLUB',
      startYear: 2025,
      endYear: 2026,
      description: 'Catalog HTTP E2E',
    },
    'seasons'
  );

  result = await request(`/api/v1/admin/seasons/${season.id}`);
  await assertSuccess(result);
  assert.equal(result.data.data.season.id, season.id);

  // Club season uses two consecutive years and its name is generated by Backend.
  assert.equal(season.name, '2025/26');
  result = await request(`/api/v1/admin/seasons/${season.id}`, {
    method: 'PATCH',
    body: { startYear: 2026, endYear: 2027 },
    csrf: true,
  });
  await assertSuccess(result);
  assert.equal(result.data.data.season.name, '2026/27');
  assert.equal(result.data.data.season.startYear, 2026);
  assert.equal(result.data.data.season.endYear, 2027);

  // Year range không hợp lệ phải trả 422.
  result = await request(`/api/v1/admin/seasons/${season.id}`, {
    method: 'PATCH',
    body: { startYear: 2027 },
    csrf: true,
  });
  assert.equal(result.response.status, 422);
  assert.equal(result.data?.success, false);

  await updateStatus(
    `/api/v1/admin/seasons/${season.id}/status`,
    'INACTIVE'
  );

  await updateStatus(
    `/api/v1/admin/seasons/${season.id}/status`,
    'ACTIVE'
  );

  // Public Catalog routes không yêu cầu Admin session.
  const publicCatalogRoutes = [
    { path: '/api/v1/categories', key: 'categories' },
    { path: '/api/v1/teams', key: 'teams' },
    { path: '/api/v1/seasons', key: 'seasons' },
  ];

  for (const { path, key } of publicCatalogRoutes) {
    result = await request(path, {
      authenticated: false,
      origin: null,
    });

    await assertSuccess(result);

    assert.ok(
      Array.isArray(result.data?.data?.[key]),
      `Expected ${key} array in response from ${path}`
    );
  }
});

after(async () => {
  try {
    // Chỉ xóa những ID được tạo thành công bởi bài test này.
    if (createdIds.categories.length) {
      await prisma.category.deleteMany({
        where: { id: { in: createdIds.categories } },
      });
    }

    if (createdIds.teams.length) {
      await prisma.team.deleteMany({
        where: { id: { in: createdIds.teams } },
      });
    }

    if (createdIds.seasons.length) {
      await prisma.season.deleteMany({
        where: { id: { in: createdIds.seasons } },
      });
    }
  } finally {
    if (server) {
      await new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections?.();
      });
    }

    await closeSessionPool();
    await prisma.$disconnect();
  }
});
