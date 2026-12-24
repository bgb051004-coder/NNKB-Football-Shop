import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test, { after, before } from 'node:test';
import { loadDevelopmentEnvironment } from '../src/config/development-environment.js';

// Always validate the development DB before importing app or Prisma.
loadDevelopmentEnvironment();

const [{ default: app }, { default: prisma }, { closeSessionPool, querySessionStore }] =
  await Promise.all([
    import('../src/app.js'),
    import('../src/config/prisma.js'),
    import('../src/config/session.js'),
  ]);

const FRONTEND_ORIGIN = process.env.FRONTEND_URL || 'http://localhost:5173';
const ADMIN_EMAIL = process.env.NNKB_E2E_ADMIN_EMAIL || 'admin@nnkb.test';
const ADMIN_PASSWORD = process.env.NNKB_E2E_ADMIN_PASSWORD;
const suffix = randomUUID();
const customerEmail = `auth-e2e-${suffix}@example.test`;
const customerPassword = 'CustomerStart123';
const changedPassword = 'CustomerChanged456';
const createdAccountIds = [];
const auditLogIds = [];

let server;
let baseUrl;
let adminAccount;
let originalAdminFullName;

class ApiClient {
  cookie = '';
  csrfToken = '';

  updateCookie(response) {
    const cookies = response.headers.getSetCookie?.() ?? [];
    const sessionCookie = cookies.find((value) => value.startsWith('nnkb.sid='));

    if (sessionCookie) {
      this.cookie = sessionCookie.split(';', 1)[0];
    }
  }

  async request(path, {
    method = 'GET',
    body,
    csrf = false,
    origin = FRONTEND_ORIGIN,
    authenticated = true,
  } = {}) {
    const headers = {};
    if (origin) headers.Origin = origin;
    if (authenticated && this.cookie) headers.Cookie = this.cookie;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (csrf) headers['X-CSRF-Token'] = this.csrfToken;

    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });

    this.updateCookie(response);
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

  async getCsrfToken() {
    const { response, data } = await this.request('/api/v1/auth/csrf');
    assert.equal(response.status, 200, JSON.stringify(data));
    assert.equal(data?.success, true);
    assert.equal(typeof data?.data?.csrfToken, 'string');
    this.csrfToken = data.data.csrfToken;
  }

  async login(email, password) {
    await this.getCsrfToken();
    const result = await this.request('/api/v1/auth/login', {
      method: 'POST',
      csrf: true,
      body: { email, password },
    });
    if (result.response.ok) {
      // Login regenerates the session ID, so the pre-login CSRF token is no longer valid.
      await this.getCsrfToken();
    }
    return result;
  }

  async register(input) {
    await this.getCsrfToken();
    const result = await this.request('/api/v1/auth/register', {
      method: 'POST',
      csrf: true,
      body: input,
    });
    if (result.response.ok) {
      // Registration also regenerates the session ID.
      await this.getCsrfToken();
    }
    return result;
  }
}

const customerA = new ApiClient();
const customerB = new ApiClient();
const customerC = new ApiClient();
const adminA = new ApiClient();
const adminB = new ApiClient();
const adminC = new ApiClient();
const adminD = new ApiClient();

function assertApiError(result, status, code) {
  assert.equal(result.response.status, status, JSON.stringify(result.data));
  assert.equal(result.data?.success, false, JSON.stringify(result.data));
  assert.equal(result.data?.error?.code, code, JSON.stringify(result.data));
}

async function assertAuthenticated(client, expectedRole) {
  const result = await client.request('/api/v1/auth/me');
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data?.data?.account?.role, expectedRole);
  return result.data.data.account;
}

async function assertUnauthenticated(client) {
  const result = await client.request('/api/v1/auth/me');
  assertApiError(result, 401, 'UNAUTHENTICATED');
}

before(async () => {
  server = app.listen(0, '127.0.0.1');

  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });

  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

test('Auth HTTP E2E: logout right after register or login needs a refreshed CSRF token', async () => {
  const email = `auth-logout-e2e-${suffix}@example.test`;

  for (const path of ['register', 'login']) {
    const client = new ApiClient();
    await client.getCsrfToken();
    const staleToken = client.csrfToken;
    const authenticated = await client.request(`/api/v1/auth/${path}`, {
      method: 'POST',
      csrf: true,
      body: {
        ...(path === 'register' ? { fullName: 'Auth Logout E2E' } : {}),
        email,
        password: customerPassword,
      },
    });
    assert.equal(
      authenticated.response.status,
      path === 'register' ? 201 : 200,
      JSON.stringify(authenticated.data)
    );
    if (path === 'register') createdAccountIds.push(authenticated.data.data.account.id);

    // The session was regenerated: the old token is rejected and the session stays alive.
    const staleLogout = await client.request('/api/v1/auth/logout', { method: 'POST', csrf: true });
    assertApiError(staleLogout, 403, 'CSRF_TOKEN_INVALID');
    await assertAuthenticated(client, 'CUSTOMER');

    await client.getCsrfToken();
    assert.notEqual(client.csrfToken, staleToken);
    const cookieBeforeLogout = client.cookie;
    const logout = await client.request('/api/v1/auth/logout', { method: 'POST', csrf: true });
    assert.equal(logout.response.status, 204);

    // Replaying the old cookie proves the session was destroyed on the server.
    client.cookie = cookieBeforeLogout;
    await assertUnauthenticated(client);
  }
});

test('Auth HTTP E2E: Customer lifecycle, password/session revocation, locked account and Admin profile/session', async () => {
  // Unauthenticated requests must not expose an account.
  await assertUnauthenticated(customerA);

  const registration = await customerA.register({
    fullName: 'Auth E2E Customer',
    email: customerEmail,
    password: customerPassword,
  });

  assert.equal(registration.response.status, 201, JSON.stringify(registration.data));
  assert.equal(registration.data?.data?.account?.role, 'CUSTOMER');
  assert.equal(registration.data?.data?.account?.email, customerEmail);
  createdAccountIds.push(registration.data.data.account.id);
  await assertAuthenticated(customerA, 'CUSTOMER');

  // Duplicate email registration must fail without creating another account.
  const duplicateClient = new ApiClient();
  const duplicate = await duplicateClient.register({
    fullName: 'Duplicate Customer',
    email: customerEmail.toUpperCase(),
    password: customerPassword,
  });
  assertApiError(duplicate, 409, 'EMAIL_ALREADY_EXISTS');

  // A second login creates an independent session for the same customer.
  const secondLogin = await customerB.login(customerEmail, customerPassword);
  assert.equal(secondLogin.response.status, 200, JSON.stringify(secondLogin.data));
  await assertAuthenticated(customerB, 'CUSTOMER');

  // Wrong credentials must not authenticate the client.
  const invalidClient = new ApiClient();
  const invalidLogin = await invalidClient.login(customerEmail, 'WrongPassword123');
  assertApiError(invalidLogin, 401, 'INVALID_CREDENTIALS');
  await assertUnauthenticated(invalidClient);

  // Password change preserves the current session and revokes the other session.
  const passwordChange = await customerA.request('/api/v1/auth/password', {
    method: 'PATCH',
    csrf: true,
    body: {
      currentPassword: customerPassword,
      newPassword: changedPassword,
      confirmNewPassword: changedPassword,
    },
  });
  assert.equal(passwordChange.response.status, 200, JSON.stringify(passwordChange.data));
  assert.equal(passwordChange.data?.data?.passwordChanged, true);
  await assertAuthenticated(customerA, 'CUSTOMER');
  await assertUnauthenticated(customerB);

  const oldPasswordLogin = await new ApiClient().login(customerEmail, customerPassword);
  assertApiError(oldPasswordLogin, 401, 'INVALID_CREDENTIALS');

  const newPasswordClient = new ApiClient();
  const newPasswordLogin = await newPasswordClient.login(customerEmail, changedPassword);
  assert.equal(newPasswordLogin.response.status, 200, JSON.stringify(newPasswordLogin.data));
  await assertAuthenticated(newPasswordClient, 'CUSTOMER');

  // LOCKED is the only non-active AccountStatus in the Prisma schema.
  await prisma.account.update({
    where: { id: registration.data.data.account.id },
    data: { status: 'LOCKED' },
  });
  await assertUnauthenticated(customerA);
  await assertUnauthenticated(newPasswordClient);

  const remainingCustomerSessions = await querySessionStore(
    'SELECT COUNT(*)::int AS count FROM "user_sessions" WHERE "sess"->>\'accountId\' = $1',
    [registration.data.data.account.id]
  );
  assert.equal(remainingCustomerSessions.rows[0].count, 0);

  // Admin login is intentionally single-session: a new login revokes the old one.
  assert.ok(ADMIN_PASSWORD, 'Set NNKB_E2E_ADMIN_PASSWORD before running Auth HTTP E2E.');
  adminAccount = await prisma.account.findFirst({
    where: { email: { equals: ADMIN_EMAIL, mode: 'insensitive' }, role: 'ADMIN' },
    select: { id: true, fullName: true },
  });
  assert.ok(adminAccount, 'Provision the development Admin account before running this test.');
  originalAdminFullName = adminAccount.fullName;

  const adminLoginAuditStartedAt = new Date();
  const firstAdminLogin = await adminA.login(ADMIN_EMAIL, ADMIN_PASSWORD);
  assert.equal(firstAdminLogin.response.status, 200, JSON.stringify(firstAdminLogin.data));
  await assertAuthenticated(adminA, 'ADMIN');

  const updatedFullName = `Auth E2E Admin ${suffix.slice(0, 8)}`;
  const profileUpdate = await adminA.request('/api/v1/admin/profile', {
    method: 'PATCH',
    csrf: true,
    body: { fullName: updatedFullName },
  });
  assert.equal(profileUpdate.response.status, 200, JSON.stringify(profileUpdate.data));
  assert.equal(profileUpdate.data?.data?.profile?.fullName, updatedFullName);

  const auditEntries = await prisma.auditLog.findMany({
    where: {
      actorAccountId: adminAccount.id,
      entityId: adminAccount.id,
      action: 'ADMIN_PROFILE_UPDATED',
      newData: { path: ['fullName'], equals: updatedFullName },
    },
    select: { id: true },
  });
  assert.equal(auditEntries.length, 1, 'Profile update should create one AuditLog entry.');
  auditLogIds.push(...auditEntries.map((entry) => entry.id));

  const secondAdminLogin = await adminB.login(ADMIN_EMAIL, ADMIN_PASSWORD);
  assert.equal(secondAdminLogin.response.status, 200, JSON.stringify(secondAdminLogin.data));
  await assertUnauthenticated(adminA);
  await assertAuthenticated(adminB, 'ADMIN');

  // Two real login requests are issued concurrently; only the last session survives.
  const concurrentLogins = await Promise.all([
    adminC.login(ADMIN_EMAIL, ADMIN_PASSWORD),
    adminD.login(ADMIN_EMAIL, ADMIN_PASSWORD),
  ]);
  assert.ok(concurrentLogins.every((result) => result.response.status === 200));

  const concurrentSessionResults = await Promise.all([
    adminC.request('/api/v1/auth/me'),
    adminD.request('/api/v1/auth/me'),
  ]);
  const authenticatedConcurrentClients = concurrentSessionResults
    .filter((result) => result.response.status === 200);
  const revokedConcurrentClients = concurrentSessionResults
    .filter((result) => result.response.status === 401);
  assert.equal(authenticatedConcurrentClients.length, 1);
  assert.equal(revokedConcurrentClients.length, 1);

  const activeAdminClient = concurrentSessionResults[0].response.status === 200
    ? adminC
    : adminD;
  const storedAdminSessions = await querySessionStore(
    'SELECT COUNT(*)::int AS count FROM "user_sessions" WHERE "sess"->>\'accountId\' = $1',
    [adminAccount.id]
  );
  assert.equal(storedAdminSessions.rows[0].count, 1);

  const adminLoginAuditEntries = await prisma.auditLog.findMany({
    where: {
      actorAccountId: adminAccount.id,
      action: { in: ['ADMIN_LOGIN_SUCCEEDED', 'ADMIN_LOGIN_FAILED'] },
      createdAt: { gte: adminLoginAuditStartedAt },
    },
    select: { id: true },
  });
  auditLogIds.push(...adminLoginAuditEntries.map((entry) => entry.id));

  await assertUnauthenticated(adminB);

  // Logout destroys the one remaining Admin session and clears authentication.
  await activeAdminClient.getCsrfToken();
  const logout = await activeAdminClient.request('/api/v1/auth/logout', {
    method: 'POST',
    csrf: true,
  });
  assert.equal(logout.response.status, 204);
  await assertUnauthenticated(activeAdminClient);
});

after(async () => {
  try {
    // Restore the shared development Admin profile and remove only test-created audit rows.
    if (adminAccount && originalAdminFullName !== undefined) {
      await prisma.account.update({
        where: { id: adminAccount.id },
        data: { fullName: originalAdminFullName },
      });
    }

    if (auditLogIds.length) {
      await prisma.auditLog.deleteMany({ where: { id: { in: auditLogIds } } });
    }

    if (adminAccount) {
      await querySessionStore(
        `DELETE FROM "user_sessions" WHERE "sess"->>'accountId' = $1`,
        [adminAccount.id]
      );
    }

    if (createdAccountIds.length) {
      await querySessionStore(
        'DELETE FROM "user_sessions" WHERE "sess"->>\'accountId\' = ANY($1::text[])',
        [createdAccountIds]
      );
      await prisma.account.deleteMany({
        where: { id: { in: createdAccountIds } },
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
