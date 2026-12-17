import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import {
  DEVELOPMENT_DATABASE_IDENTITY,
  DEVELOPMENT_DATABASE_USERNAME,
  loadDevelopmentEnvironment,
} from '../src/config/development-environment.js';

const apiBaseUrl = 'http://localhost:5000/api/v1';
const expectedDatabase = 'nnkb_football_shop_dev';
const expectedDatabaseUser = DEVELOPMENT_DATABASE_USERNAME;
let frontendOrigin = 'http://localhost:5173';
const runId = randomUUID().replaceAll('-', '').slice(0, 12);
const namePrefix = `E2E_TEST_${runId}`;
const runMarker = `E2E_HTTP_E2E_TEAM_RUN:${runId}`;
const results = new Map();
const createdTeams = new Map();
const plannedTests = [
  'Dev database identity preflight',
  'Guest public Team list and response structure',
  'Guest Admin Team API returns 401',
  'Admin login',
  'Customer login',
  'Customer public Team list and response structure',
  'Customer cannot access Admin Team API',
  'Admin can access Admin Team API',
  'Mutation without CSRF token is rejected',
  'Mutation with invalid CSRF token is rejected',
  'Mutation from untrusted Origin is rejected',
  'E2E Team name prefix is unused',
  'Create rejects missing name',
  'Create rejects blank name',
  'Create rejects a name over 100 characters',
  'Create rejects client-supplied normalizedName',
  'Create accepts a valid Team',
  'Create rejects an exact duplicate name',
  'Create accepts a second Team',
  'Create accepts a third Team',
  'Create accepts a Vietnamese normalization fixture',
  'Create rejects a normalized duplicate name',
  'Admin list pagination page one',
  'Admin list pagination page two',
  'Admin list sorts descending by name',
  'Admin reads an existing Team',
  'Admin receives 404 for a missing Team',
  'Admin updates a Team',
  'Update rejects a name used by another Team',
  'Update returns 404 for a missing Team',
  'Update rejects invalid data',
  'Team can be made INACTIVE',
  'Public list hides an INACTIVE Team',
  'Team can be reactivated',
  'Public list returns a reactivated Team',
  'All E2E-created Teams are left INACTIVE',
  'Temporary Admin session is logged out',
  'Temporary Customer session is logged out',
];

class E2EAbort extends Error {}

function safeDiagnostic(error) {
  const message = error instanceof Error ? error.message : String(error);
  return message
    .replace(/postgres(?:ql)?:\/\/[^\s"'`]+/gi, '[database URL redacted]')
    .replace(/\b(password|passwd|secret|token|cookie)\s*[:=]\s*[^,\s;]+/gi, '$1=[redacted]')
    .replace(/[\r\n\t]+/g, ' ')
    .slice(0, 300);
}

function responseCode(response) {
  return response.body?.error?.code;
}

function assertResponse(response, status, code, predicate, label) {
  const actualCode = responseCode(response);
  assert.equal(
    response.status,
    status,
    `${label}: expected HTTP ${status}, received HTTP ${response.status}${actualCode ? ` ${actualCode}` : ''}.`
  );
  if (code) {
    assert.equal(
      actualCode,
      code,
      `${label}: expected error code ${code}, received ${actualCode || 'none'}.`
    );
  }
  if (predicate) {
    assert.ok(predicate(response.body), `${label}: response structure or values were unexpected.`);
  }
  return response.body;
}

async function runTest(name, action) {
  try {
    const result = await action();
    results.set(name, true);
    console.log(`PASS ${name}`);
    return result;
  } catch (error) {
    results.set(name, false);
    console.log(`FAIL ${name} (${safeDiagnostic(error)})`);
    throw new E2EAbort(name);
  }
}

function rememberTeam(team) {
  if (typeof team?.id !== 'string') return;
  const previous = createdTeams.get(team.id);
  createdTeams.set(team.id, {
    id: team.id,
    name: team.name || previous?.name || '(name unavailable)',
    status: team.status || previous?.status || 'UNKNOWN',
  });
}

async function apiRequest(method, path, {
  session,
  body,
  origin = frontendOrigin,
  includeCsrf = true,
  csrfToken,
} = {}) {
  const headers = { Accept: 'application/json' };
  if (method === 'POST' && path === '/admin/teams') {
    writeAttempted = true;
  }
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (origin) headers.Origin = origin;
  if (session?.cookie) headers.Cookie = session.cookie;
  if (csrfToken !== undefined) {
    headers['X-CSRF-Token'] = csrfToken;
  } else if (includeCsrf && session?.csrfToken) {
    headers['X-CSRF-Token'] = session.csrfToken;
  }

  let response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method,
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch (error) {
    const causeCode = error?.cause?.code;
    throw new Error(
      causeCode
        ? `Local HTTP request failed (${causeCode}); confirm the development Backend is running.`
        : 'Local HTTP request failed; confirm the development Backend is running.'
    );
  }

  const setCookie = response.headers.get('set-cookie');
  if (session && setCookie) {
    session.cookie = setCookie.split(';', 1)[0];
  }

  let responseBody = null;
  if (response.status !== 204) {
    try {
      responseBody = await response.json();
    } catch {
      responseBody = null;
    }
  }

  if (
    method === 'POST'
    && path === '/admin/teams'
    && typeof responseBody?.data?.team?.id === 'string'
  ) {
    rememberTeam(responseBody.data.team);
  } else if (method === 'PATCH') {
    const id = path.match(/^\/admin\/teams\/([0-9a-f-]+)(?:\/status)?$/i)?.[1];
    if (id && createdTeams.has(id) && responseBody?.data?.team) {
      rememberTeam(responseBody.data.team);
    }
  }

  return { status: response.status, body: responseBody };
}

async function refreshCsrfToken(session) {
  const response = await apiRequest('GET', '/auth/csrf', {
    session,
    origin: null,
    includeCsrf: false,
  });
  assertResponse(
    response,
    200,
    null,
    (body) => typeof body?.data?.csrfToken === 'string'
      && typeof session.cookie === 'string'
      && session.cookie.length > 0,
    'CSRF session setup'
  );
  session.csrfToken = response.body.data.csrfToken;
}

async function loginAccount(email, password, expectedRole, session) {
  await refreshCsrfToken(session);
  const response = await apiRequest('POST', '/auth/login', {
    session,
    body: { email, password },
  });
  const passed = response.status === 200
    && response.body?.success === true
    && response.body?.data?.account?.email === email
    && response.body?.data?.account?.role === expectedRole
    && typeof session.cookie === 'string'
    && session.cookie.length > 0;
  return { passed, response };
}

function readHiddenPassword(prompt) {
  const input = process.stdin;
  const output = process.stdout;
  if (!input.isTTY || typeof input.setRawMode !== 'function') {
    throw new Error('A TTY is required for hidden password input.');
  }

  const wasRaw = input.isRaw === true;
  input.setEncoding('utf8');
  input.setRawMode(true);
  input.resume();
  output.write(prompt);

  return new Promise((resolve, reject) => {
    let password = '';
    let settled = false;

    const finish = (error) => {
      if (settled) return;
      settled = true;
      input.off('data', onData);
      input.off('error', onError);

      try {
        input.setRawMode(wasRaw);
      } catch (restoreError) {
        error = error || restoreError;
      }

      input.pause();
      output.write('\n');
      if (error) {
        password = '';
        reject(error);
      } else {
        resolve(password);
        password = '';
      }
    };

    const onData = (chunk) => {
      for (const character of chunk) {
        if (character === '\u0003' || character === '\u0004') {
          finish(new Error('Hidden password input was cancelled.'));
          return;
        }
        if (character === '\r' || character === '\n') {
          finish();
          return;
        }
        if (character === '\u007f' || character === '\b') {
          password = Array.from(password).slice(0, -1).join('');
          continue;
        }
        if (character.codePointAt(0) >= 0x20) password += character;
      }
    };

    const onError = () => finish(new Error('Terminal input failed.'));
    input.on('data', onData);
    input.once('error', onError);
  });
}

async function preflightDatabase() {
  const identity = loadDevelopmentEnvironment();
  assert.equal(
    identity,
    DEVELOPMENT_DATABASE_IDENTITY,
    'Development guard did not approve the expected Dev database identity.'
  );
  assert.equal(
    identity,
    'localhost:5433/nnkb_football_shop_dev',
    'Development database identity is not the approved Dev target.'
  );
  frontendOrigin = new URL(
    process.env.FRONTEND_URL || 'http://localhost:5173'
  ).origin;

  const { default: prisma } = await import('../src/config/prisma.js');
  try {
    const rows = await prisma.$queryRaw`
      SELECT current_database() AS database_name, current_user AS database_user
    `;
    assert.equal(
      rows[0]?.database_name,
      expectedDatabase,
      'Connected PostgreSQL database is not nnkb_football_shop_dev.'
    );
    assert.equal(
      rows[0]?.database_user,
      expectedDatabaseUser,
      'Connected PostgreSQL role is not nnkb_dev_user.'
    );
  } finally {
    await prisma.$disconnect();
  }
}

async function listAdminTeams(session, query = '') {
  return apiRequest(
    'GET',
    `/admin/teams${query ? `?${query}` : ''}`,
    { session, origin: null, includeCsrf: false }
  );
}

function resultWithoutThrow(name, passed, detail = '') {
  results.set(name, passed);
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`);
}

async function cleanupTeams(adminSession, writeAttempted) {
  const testName = 'All E2E-created Teams are left INACTIVE';
  if (!writeAttempted) {
    resultWithoutThrow(testName, true, 'no Team creation requests were made');
    return;
  }
  if (!adminSession?.cookie) {
    resultWithoutThrow(testName, false, 'no authenticated Admin session is available for cleanup');
    return;
  }

  const candidates = new Map(createdTeams);
  let listingError = '';
  try {
    const query = new URLSearchParams({
      keyword: namePrefix,
      page: '1',
      limit: '100',
      sortBy: 'name',
      sortOrder: 'asc',
    });
    const response = await listAdminTeams(adminSession, query.toString());
    if (response.status !== 200 || !Array.isArray(response.body?.data?.items)) {
      listingError = `GET /admin/teams returned HTTP ${response.status}${responseCode(response) ? ` ${responseCode(response)}` : ''}.`;
    } else {
      for (const team of response.body.data.items) {
        if (
          typeof team.name === 'string'
          && team.name.startsWith(namePrefix)
          && team.description === runMarker
          && typeof team.id === 'string'
        ) {
          candidates.set(team.id, {
            id: team.id,
            name: team.name,
            status: team.status,
          });
        }
      }
    }
  } catch (error) {
    listingError = safeDiagnostic(error);
  }

  let cleanupPassed = !listingError;
  if (listingError) {
    console.log(`Cleanup scan failed: ${listingError}`);
  }

  if (candidates.size > 0) {
    try {
      await refreshCsrfToken(adminSession);
    } catch (error) {
      cleanupPassed = false;
      console.log(`Cleanup could not refresh CSRF token: ${safeDiagnostic(error)}`);
    }
  }

  for (const team of candidates.values()) {
    let response;
    let failure = '';
    try {
      response = await apiRequest(
        'PATCH',
        `/admin/teams/${team.id}/status`,
        { session: adminSession, body: { status: 'INACTIVE' } }
      );
      if (
        response.status !== 200
        || response.body?.data?.team?.status !== 'INACTIVE'
      ) {
        failure = `HTTP ${response.status}${responseCode(response) ? ` ${responseCode(response)}` : ''}; Team was not confirmed INACTIVE.`;
      } else {
        rememberTeam(response.body.data.team);
      }
    } catch (error) {
      failure = safeDiagnostic(error);
    }

    if (failure) {
      cleanupPassed = false;
      console.log(`Cleanup failed for Team ${team.id} (${team.name}): ${failure}`);
    }
  }

  resultWithoutThrow(
    testName,
    cleanupPassed,
    cleanupPassed ? '' : 'review the per-Team cleanup diagnostics above'
  );
}

async function logoutTestSession(label, session) {
  if (!session?.cookie) return;

  const testName = `Temporary ${label} session is logged out`;
  try {
    if (!session.csrfToken) await refreshCsrfToken(session);
    const response = await apiRequest('POST', '/auth/logout', { session });
    resultWithoutThrow(
      testName,
      response.status === 204,
      response.status === 204
        ? ''
        : `HTTP ${response.status}${responseCode(response) ? ` ${responseCode(response)}` : ''}`
    );
  } catch (error) {
    resultWithoutThrow(testName, false, safeDiagnostic(error));
  }
}

let adminSession;
let customerSession;
let adminPassword = '';
let customerPassword = '';
let preflightPassed = false;
let writeAttempted = false;

try {
  await runTest('Dev database identity preflight', async () => {
    await preflightDatabase();
    preflightPassed = true;
    console.log('Preflight: localhost:5433/nnkb_football_shop_dev, nnkb_dev_user verified.');
  });

  await runTest('Guest public Team list and response structure', async () => {
    const response = await apiRequest('GET', '/teams', {
      origin: null,
      includeCsrf: false,
    });
    assertResponse(
      response,
      200,
      null,
      (body) => body?.success === true
        && Array.isArray(body?.data?.teams)
        && body.data.teams.every((team) => (
          typeof team.id === 'string' && typeof team.name === 'string'
        )),
      'Guest public Team list'
    );
  });

  await runTest('Guest Admin Team API returns 401', async () => {
    const response = await apiRequest('GET', '/admin/teams', {
      origin: null,
      includeCsrf: false,
    });
    assertResponse(response, 401, 'UNAUTHENTICATED', null, 'Guest Admin Team API');
  });

  adminPassword = await readHiddenPassword('Admin password (hidden): ');
  adminSession = { cookie: '', csrfToken: '' };
  await runTest('Admin login', async () => {
    const login = await loginAccount(
      'admin@nnkb.test',
      adminPassword,
      'ADMIN',
      adminSession
    );
    assert.ok(
      login.passed,
      `Login returned HTTP ${login.response.status}${responseCode(login.response) ? ` ${responseCode(login.response)}` : ''}.`
    );
  });
  adminPassword = '';
  await refreshCsrfToken(adminSession);

  customerPassword = await readHiddenPassword('Customer password (hidden): ');
  customerSession = { cookie: '', csrfToken: '' };
  await runTest('Customer login', async () => {
    const login = await loginAccount(
      'customer.test@nnkb.test',
      customerPassword,
      'CUSTOMER',
      customerSession
    );
    assert.ok(
      login.passed,
      `Login returned HTTP ${login.response.status}${responseCode(login.response) ? ` ${responseCode(login.response)}` : ''}.`
    );
  });
  customerPassword = '';
  await refreshCsrfToken(customerSession);

  await runTest('Customer public Team list and response structure', async () => {
    const response = await apiRequest('GET', '/teams', {
      session: customerSession,
      origin: null,
      includeCsrf: false,
    });
    assertResponse(
      response,
      200,
      null,
      (body) => body?.success === true
        && Array.isArray(body?.data?.teams)
        && body.data.teams.every((team) => (
          typeof team.id === 'string' && typeof team.name === 'string'
        )),
      'Customer public Team list'
    );
  });

  await runTest('Customer cannot access Admin Team API', async () => {
    const response = await listAdminTeams(customerSession);
    assertResponse(response, 403, 'FORBIDDEN', null, 'Customer Admin Team API');
  });

  await runTest('Admin can access Admin Team API', async () => {
    const response = await listAdminTeams(adminSession);
    assertResponse(
      response,
      200,
      null,
      (body) => body?.success === true
        && Array.isArray(body?.data?.items)
        && Number.isInteger(body?.data?.pagination?.page)
        && Number.isInteger(body?.data?.pagination?.totalItems),
      'Admin Team list'
    );
  });

  const createPath = '/admin/teams';
  const testDescription = runMarker;
  const csrfBody = { name: `${namePrefix} CSRF check`, description: runMarker };

  await runTest('Mutation without CSRF token is rejected', async () => {
    const response = await apiRequest('POST', createPath, {
      session: adminSession,
      body: csrfBody,
      includeCsrf: false,
    });
    assertResponse(response, 403, 'CSRF_TOKEN_INVALID', null, 'Missing CSRF token');
  });

  await runTest('Mutation with invalid CSRF token is rejected', async () => {
    const response = await apiRequest('POST', createPath, {
      session: adminSession,
      body: csrfBody,
      csrfToken: 'invalid-e2e-token',
    });
    assertResponse(response, 403, 'CSRF_TOKEN_INVALID', null, 'Invalid CSRF token');
  });

  await runTest('Mutation from untrusted Origin is rejected', async () => {
    const response = await apiRequest('POST', createPath, {
      session: adminSession,
      body: csrfBody,
      origin: 'https://attacker.invalid',
    });
    assertResponse(response, 403, 'ORIGIN_NOT_ALLOWED', null, 'Untrusted Origin');
  });

  const prefixQuery = new URLSearchParams({
    keyword: namePrefix,
    page: '1',
    limit: '100',
    sortBy: 'name',
    sortOrder: 'asc',
  });
  await runTest('E2E Team name prefix is unused', async () => {
    const response = await listAdminTeams(adminSession, prefixQuery.toString());
    assertResponse(
      response,
      200,
      null,
      (body) => body?.data?.pagination?.totalItems === 0,
      'Unique Team prefix check'
    );
  });

  const pageAName = `${namePrefix} Page A`;
  const pageBName = `${namePrefix} Page B`;
  const pageCName = `${namePrefix} Page C`;
  const normalizedName = `${namePrefix} Đội Bóng`;

  await runTest('Create rejects missing name', async () => {
    writeAttempted = true;
    const response = await apiRequest('POST', createPath, {
      session: adminSession,
      body: { description: testDescription },
    });
    assertResponse(response, 400, 'BAD_REQUEST', null, 'Missing Team name');
  });

  await runTest('Create rejects blank name', async () => {
    writeAttempted = true;
    const response = await apiRequest('POST', createPath, {
      session: adminSession,
      body: { name: '   ', description: testDescription },
    });
    assertResponse(response, 422, 'VALIDATION_ERROR', null, 'Blank Team name');
  });

  await runTest('Create rejects a name over 100 characters', async () => {
    writeAttempted = true;
    const response = await apiRequest('POST', createPath, {
      session: adminSession,
      body: { name: 'T'.repeat(101), description: testDescription },
    });
    assertResponse(response, 422, 'VALIDATION_ERROR', null, 'Overlong Team name');
  });

  await runTest('Create rejects client-supplied normalizedName', async () => {
    writeAttempted = true;
    const response = await apiRequest('POST', createPath, {
      session: adminSession,
      body: {
        name: `${namePrefix} Normalized payload`,
        normalizedName: 'client-controlled',
        description: testDescription,
      },
    });
    assertResponse(response, 400, 'BAD_REQUEST', null, 'Client normalizedName');
  });

  const pageA = await runTest('Create accepts a valid Team', async () => {
    writeAttempted = true;
    const response = await apiRequest('POST', createPath, {
      session: adminSession,
      body: { name: pageAName, description: testDescription },
    });
    const body = assertResponse(
      response,
      201,
      null,
      (value) => typeof value?.data?.team?.id === 'string'
        && value.data.team.name === pageAName
        && value.data.team.status === 'ACTIVE',
      'Create Team'
    );
    return body.data.team;
  });
  const pageAId = pageA.id;

  await runTest('Create rejects an exact duplicate name', async () => {
    writeAttempted = true;
    const response = await apiRequest('POST', createPath, {
      session: adminSession,
      body: { name: pageAName, description: testDescription },
    });
    assertResponse(response, 409, 'TEAM_NAME_CONFLICT', null, 'Exact duplicate Team name');
  });

  await runTest('Create accepts a second Team', async () => {
    writeAttempted = true;
    const response = await apiRequest('POST', createPath, {
      session: adminSession,
      body: { name: pageBName, description: testDescription },
    });
    const body = assertResponse(
      response,
      201,
      null,
      (value) => typeof value?.data?.team?.id === 'string',
      'Create second Team'
    );
    return body.data.team;
  });

  await runTest('Create accepts a third Team', async () => {
    writeAttempted = true;
    const response = await apiRequest('POST', createPath, {
      session: adminSession,
      body: { name: pageCName, description: testDescription },
    });
    assertResponse(
      response,
      201,
      null,
      (value) => typeof value?.data?.team?.id === 'string',
      'Create third Team'
    );
  });

  await runTest('Create accepts a Vietnamese normalization fixture', async () => {
    writeAttempted = true;
    const response = await apiRequest('POST', createPath, {
      session: adminSession,
      body: { name: normalizedName, description: testDescription },
    });
    assertResponse(
      response,
      201,
      null,
      (value) => typeof value?.data?.team?.id === 'string',
      'Create Vietnamese Team fixture'
    );
  });

  await runTest('Create rejects a normalized duplicate name', async () => {
    writeAttempted = true;
    const response = await apiRequest('POST', createPath, {
      session: adminSession,
      body: {
        name: `${namePrefix.toLowerCase()} doi bong`,
        description: testDescription,
      },
    });
    assertResponse(response, 409, 'TEAM_NAME_CONFLICT', null, 'Normalized duplicate Team name');
  });

  const pageQuery = (page, sortOrder = 'asc', limit = 2) => new URLSearchParams({
    keyword: `${namePrefix} Page`,
    page: String(page),
    limit: String(limit),
    sortBy: 'name',
    sortOrder,
  }).toString();

  await runTest('Admin list pagination page one', async () => {
    const response = await listAdminTeams(adminSession, pageQuery(1));
    assertResponse(
      response,
      200,
      null,
      (body) => body?.data?.pagination?.page === 1
        && body.data.pagination.limit === 2
        && body.data.pagination.totalItems === 3
        && body.data.pagination.totalPages === 2
        && body.data.items.map((team) => team.name).join('|')
          === [pageAName, pageBName].join('|'),
      'Team pagination page one'
    );
  });

  await runTest('Admin list pagination page two', async () => {
    const response = await listAdminTeams(adminSession, pageQuery(2));
    assertResponse(
      response,
      200,
      null,
      (body) => body?.data?.pagination?.page === 2
        && body.data.items.length === 1
        && body.data.items[0].name === pageCName,
      'Team pagination page two'
    );
  });

  await runTest('Admin list sorts descending by name', async () => {
    const response = await listAdminTeams(adminSession, pageQuery(1, 'desc', 3));
    assertResponse(
      response,
      200,
      null,
      (body) => body?.data?.items?.map((team) => team.name).join('|')
        === [pageCName, pageBName, pageAName].join('|'),
      'Team descending sort'
    );
  });

  await runTest('Admin reads an existing Team', async () => {
    const response = await apiRequest('GET', `/admin/teams/${pageAId}`, {
      session: adminSession,
      origin: null,
      includeCsrf: false,
    });
    assertResponse(
      response,
      200,
      null,
      (body) => body?.data?.team?.id === pageAId
        && Number.isInteger(body.data.team.productCount),
      'Read Team detail'
    );
  });

  await runTest('Admin receives 404 for a missing Team', async () => {
    const response = await apiRequest('GET', `/admin/teams/${randomUUID()}`, {
      session: adminSession,
      origin: null,
      includeCsrf: false,
    });
    assertResponse(response, 404, 'TEAM_NOT_FOUND', null, 'Missing Team detail');
  });

  const updatedName = `${namePrefix} Page A Updated`;
  await runTest('Admin updates a Team', async () => {
    const response = await apiRequest('PATCH', `/admin/teams/${pageAId}`, {
      session: adminSession,
      body: { name: updatedName, description: testDescription },
    });
    assertResponse(
      response,
      200,
      null,
      (body) => body?.data?.team?.name === updatedName,
      'Update Team'
    );
  });

  await runTest('Update rejects a name used by another Team', async () => {
    const response = await apiRequest('PATCH', `/admin/teams/${pageAId}`, {
      session: adminSession,
      body: { name: pageBName },
    });
    assertResponse(response, 409, 'TEAM_NAME_CONFLICT', null, 'Duplicate Team update');
  });

  await runTest('Update returns 404 for a missing Team', async () => {
    const response = await apiRequest('PATCH', `/admin/teams/${randomUUID()}`, {
      session: adminSession,
      body: { name: `${namePrefix} Missing update` },
    });
    assertResponse(response, 404, 'TEAM_NOT_FOUND', null, 'Missing Team update');
  });

  await runTest('Update rejects invalid data', async () => {
    const response = await apiRequest('PATCH', `/admin/teams/${pageAId}`, {
      session: adminSession,
      body: { name: '   ' },
    });
    assertResponse(response, 422, 'VALIDATION_ERROR', null, 'Invalid Team update');
  });

  await runTest('Team can be made INACTIVE', async () => {
    const response = await apiRequest('PATCH', `/admin/teams/${pageAId}/status`, {
      session: adminSession,
      body: { status: 'INACTIVE' },
    });
    assertResponse(
      response,
      200,
      null,
      (body) => body?.data?.team?.status === 'INACTIVE',
      'Deactivate Team'
    );
  });

  await runTest('Public list hides an INACTIVE Team', async () => {
    const response = await apiRequest('GET', '/teams', {
      origin: null,
      includeCsrf: false,
    });
    assertResponse(
      response,
      200,
      null,
      (body) => !body?.data?.teams?.some((team) => team.id === pageAId),
      'Public list inactive Team'
    );
  });

  await runTest('Team can be reactivated', async () => {
    const response = await apiRequest('PATCH', `/admin/teams/${pageAId}/status`, {
      session: adminSession,
      body: { status: 'ACTIVE' },
    });
    assertResponse(
      response,
      200,
      null,
      (body) => body?.data?.team?.status === 'ACTIVE',
      'Reactivate Team'
    );
  });

  await runTest('Public list returns a reactivated Team', async () => {
    const response = await apiRequest('GET', '/teams', {
      origin: null,
      includeCsrf: false,
    });
    assertResponse(
      response,
      200,
      null,
      (body) => body?.data?.teams?.some((team) => team.id === pageAId),
      'Public list active Team'
    );
  });
} catch (error) {
  if (!(error instanceof E2EAbort)) {
    console.error(`E2E stopped safely: ${safeDiagnostic(error)}`);
  }
} finally {
  adminPassword = '';
  customerPassword = '';

  if (preflightPassed) {
    try {
      await cleanupTeams(adminSession, writeAttempted);
    } catch (error) {
      resultWithoutThrow(
        'All E2E-created Teams are left INACTIVE',
        false,
        safeDiagnostic(error)
      );
    }
  }
  await logoutTestSession('Admin', adminSession);
  await logoutTestSession('Customer', customerSession);

  for (const name of plannedTests) {
    if (!results.has(name)) {
      results.set(name, null);
      console.log(`SKIP ${name}`);
    }
  }

  const passed = [...results.values()].filter((result) => result === true).length;
  const failed = [...results.values()].filter((result) => result === false).length;
  const skipped = [...results.values()].filter((result) => result === null).length;
  console.log(`E2E summary: ${passed} PASS, ${failed} FAIL, ${skipped} SKIP.`);
  console.log(`E2E Team prefix: ${namePrefix}`);
  if (createdTeams.size > 0) {
    console.log(`E2E-created Teams retained: ${createdTeams.size}; cleanup sets them INACTIVE.`);
    for (const team of createdTeams.values()) {
      console.log(`E2E data: ${team.name} (${team.id}) status=${team.status}`);
    }
  } else {
    console.log('No E2E Team records were confirmed created.');
  }

  if (failed > 0 || skipped > 0) process.exitCode = 1;
}
