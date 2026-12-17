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
const requestTimeoutMs = 20_000;
let frontendOrigin = 'http://localhost:5173';
const runId = randomUUID().replaceAll('-', '').slice(0, 12);
const namePrefix = `E2E_TEST_${runId}`;
const runMarker = `E2E_HTTP_E2E_SEASON_RUN:${runId}`;
const results = new Map();
const createdSeasons = new Map();
let writeAttempted = false;
let seasonPostTimedOut = false;

const plannedTests = [
  'Dev database identity preflight',
  'Guest public Season list and response structure',
  'Guest Admin Season API returns 401',
  'Admin login',
  'Customer login',
  'Customer public Season list and response structure',
  'Customer cannot access Admin Season API',
  'Admin can access Admin Season API',
  'Mutation without CSRF token is rejected',
  'Mutation with invalid CSRF token is rejected',
  'Mutation from untrusted Origin is rejected',
  'E2E Season name prefix is unused',
  'Create rejects missing name',
  'Create rejects blank name',
  'Create rejects a name over 100 characters',
  'Create rejects client-supplied normalizedName',
  'Create rejects a missing startYear',
  'Create rejects a missing endYear',
  'Create rejects a non-number startYear',
  'Create rejects a non-number endYear',
  'Create rejects startYear greater than endYear',
  'Create accepts a valid Season',
  'Create accepts a second Season',
  'Create accepts an equal-year Season boundary',
  'Update rejects client-supplied normalizedName',
  'Update rejects an empty body',
  'Update rejects a non-number year',
  'Admin list pagination page one',
  'Admin list pagination page two',
  'Admin list sorts descending by name',
  'Admin reads an existing Season',
  'Admin receives 404 for a missing Season',
  'Admin updates a Season',
  'Update accepts a valid partial year range',
  'Update rejects an invalid merged year range',
  'Update rejects invalid data',
  'Season can be made INACTIVE',
  'Public list hides an INACTIVE Season',
  'Season can be reactivated',
  'Public list returns a reactivated Season',
  'All E2E-created Seasons are left INACTIVE',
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

function rememberSeason(season) {
  if (typeof season?.id !== 'string') return;
  const previous = createdSeasons.get(season.id);
  createdSeasons.set(season.id, {
    id: season.id,
    name: season.name || previous?.name || '(name unavailable)',
    description: season.description ?? previous?.description ?? null,
    startYear: season.startYear ?? previous?.startYear,
    endYear: season.endYear ?? previous?.endYear,
    status: season.status || previous?.status || 'UNKNOWN',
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
  if (method === 'POST' && path === '/admin/seasons') {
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

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), requestTimeoutMs);
  try {
    const response = await fetch(`${apiBaseUrl}${path}`, {
      method,
      headers,
      signal: controller.signal,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const setCookie = response.headers.get('set-cookie');
    if (session && setCookie) {
      session.cookie = setCookie.split(';', 1)[0];
    }

    let responseBody = null;
    if (response.status !== 204) {
      try {
        responseBody = await response.json();
      } catch (error) {
        if (controller.signal.aborted) throw error;
        responseBody = null;
      }
    }

    if (
      method === 'POST'
      && path === '/admin/seasons'
      && typeof responseBody?.data?.season?.id === 'string'
    ) {
      rememberSeason(responseBody.data.season);
    } else if (method === 'PATCH') {
      const id = path.match(/^\/admin\/seasons\/([0-9a-f-]+)(?:\/status)?$/i)?.[1];
      if (id && createdSeasons.has(id) && responseBody?.data?.season) {
        rememberSeason(responseBody.data.season);
      }
    }

    return { status: response.status, body: responseBody };
  } catch (error) {
    if (controller.signal.aborted) {
      if (method === 'POST' && path === '/admin/seasons') {
        seasonPostTimedOut = true;
      }
      throw new Error(
        `${method} ${path} timed out after ${requestTimeoutMs / 1000} seconds.`
      );
    }

    const causeCode = error?.cause?.code;
    throw new Error(
      causeCode
        ? `Local HTTP request failed (${causeCode}); confirm the development Backend is running.`
        : 'Local HTTP request failed; confirm the development Backend is running.'
    );
  } finally {
    clearTimeout(timeout);
  }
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

async function listAdminSeasons(session, query = '') {
  return apiRequest(
    'GET',
    `/admin/seasons${query ? `?${query}` : ''}`,
    { session, origin: null, includeCsrf: false }
  );
}

function resultWithoutThrow(name, passed, detail = '') {
  results.set(name, passed);
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`);
}

function findCurrentRunSeasons(items) {
  const candidates = new Map();
  for (const season of items) {
    if (
      typeof season.id === 'string'
      && typeof season.name === 'string'
      && season.name.startsWith(namePrefix)
      && season.description === runMarker
    ) {
      candidates.set(season.id, {
        id: season.id,
        name: season.name,
        description: season.description,
        startYear: season.startYear,
        endYear: season.endYear,
        status: season.status,
      });
      rememberSeason(season);
    }
  }
  return candidates;
}

async function scanCurrentRunSeasons(adminSession) {
  const query = new URLSearchParams({
    keyword: namePrefix,
    page: '1',
    limit: '100',
    sortBy: 'name',
    sortOrder: 'asc',
  });
  const response = await listAdminSeasons(adminSession, query.toString());
  if (response.status !== 200 || !Array.isArray(response.body?.data?.items)) {
    throw new Error(
      `GET /admin/seasons returned HTTP ${response.status}${responseCode(response) ? ` ${responseCode(response)}` : ''}.`
    );
  }
  return findCurrentRunSeasons(response.body.data.items);
}

async function cleanupSeasons(adminSession) {
  const testName = 'All E2E-created Seasons are left INACTIVE';
  if (!writeAttempted) {
    resultWithoutThrow(testName, true, 'no Season creation requests were made');
    return;
  }
  if (!adminSession?.cookie) {
    resultWithoutThrow(testName, false, 'no authenticated Admin session is available for cleanup');
    return;
  }

  let candidates = new Map();
  let scanError = '';
  const scanCount = seasonPostTimedOut ? 4 : 1;
  for (let attempt = 1; attempt <= scanCount; attempt += 1) {
    try {
      candidates = await scanCurrentRunSeasons(adminSession);
      scanError = '';
      if (candidates.size > 0 || !seasonPostTimedOut) break;
    } catch (error) {
      scanError = safeDiagnostic(error);
    }

    if (attempt < scanCount) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  let cleanupPassed = !scanError;
  if (scanError) {
    console.log(`Cleanup scan failed: ${scanError}`);
  }

  for (const season of createdSeasons.values()) {
    if (!candidates.has(season.id)) {
      cleanupPassed = false;
      const reason = scanError
        ? `run marker/prefix could not be verified: ${scanError}`
        : 'run marker/prefix did not match in the Admin list; left untouched';
      console.log(
        `Cleanup could not verify Season ${season.id} (${season.name}): ${reason}.`
      );
    }
  }

  if (seasonPostTimedOut && candidates.size === 0 && !scanError) {
    cleanupPassed = false;
    console.log(
      'Cleanup could not find a Season matching this timed-out POST after four marker/prefix scans; no unverified record was changed.'
    );
  }

  let csrfError = '';
  if (candidates.size > 0) {
    try {
      await refreshCsrfToken(adminSession);
    } catch (error) {
      csrfError = safeDiagnostic(error);
      cleanupPassed = false;
      console.log(`Cleanup could not refresh CSRF token: ${csrfError}`);
    }
  }

  for (const season of candidates.values()) {
    if (csrfError) {
      console.log(
        `Cleanup failed for Season ${season.id} (${season.name}): CSRF refresh failed: ${csrfError}.`
      );
      continue;
    }

    let failure = '';
    try {
      const response = await apiRequest(
        'PATCH',
        `/admin/seasons/${season.id}/status`,
        { session: adminSession, body: { status: 'INACTIVE' } }
      );
      if (
        response.status !== 200
        || response.body?.data?.season?.status !== 'INACTIVE'
      ) {
        failure = `HTTP ${response.status}${responseCode(response) ? ` ${responseCode(response)}` : ''}; Season was not confirmed INACTIVE.`;
      } else {
        rememberSeason(response.body.data.season);
      }
    } catch (error) {
      failure = safeDiagnostic(error);
    }

    if (failure) {
      cleanupPassed = false;
      console.log(`Cleanup failed for Season ${season.id} (${season.name}): ${failure}`);
    }
  }

  resultWithoutThrow(
    testName,
    cleanupPassed,
    cleanupPassed ? '' : 'review the per-Season cleanup diagnostics above'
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

async function createSeasonFixture(testName, name, startYear, endYear) {
  return runTest(testName, async () => {
    const response = await apiRequest('POST', '/admin/seasons', {
      session: adminSession,
      body: {
        name,
        description: runMarker,
        startYear,
        endYear,
      },
    });
    const body = assertResponse(
      response,
      201,
      null,
      (value) => typeof value?.data?.season?.id === 'string'
        && value.data.season.name === name
        && value.data.season.startYear === startYear
        && value.data.season.endYear === endYear
        && value.data.season.status === 'ACTIVE',
      'Create Season'
    );
    return body.data.season;
  });
}

let adminSession;
let customerSession;
let adminPassword = '';
let customerPassword = '';
let preflightPassed = false;

try {
  await runTest('Dev database identity preflight', async () => {
    await preflightDatabase();
    preflightPassed = true;
    console.log('Preflight: localhost:5433/nnkb_football_shop_dev, nnkb_dev_user verified.');
  });

  await runTest('Guest public Season list and response structure', async () => {
    const response = await apiRequest('GET', '/seasons', {
      origin: null,
      includeCsrf: false,
    });
    assertResponse(
      response,
      200,
      null,
      (body) => body?.success === true
        && Array.isArray(body?.data?.seasons)
        && body.data.seasons.every((season) => (
          typeof season.id === 'string'
          && typeof season.name === 'string'
          && Number.isInteger(season.startYear)
          && Number.isInteger(season.endYear)
        )),
      'Guest public Season list'
    );
  });

  await runTest('Guest Admin Season API returns 401', async () => {
    const response = await apiRequest('GET', '/admin/seasons', {
      origin: null,
      includeCsrf: false,
    });
    assertResponse(response, 401, 'UNAUTHENTICATED', null, 'Guest Admin Season API');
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

  await runTest('Customer public Season list and response structure', async () => {
    const response = await apiRequest('GET', '/seasons', {
      session: customerSession,
      origin: null,
      includeCsrf: false,
    });
    assertResponse(
      response,
      200,
      null,
      (body) => body?.success === true
        && Array.isArray(body?.data?.seasons)
        && body.data.seasons.every((season) => (
          typeof season.id === 'string'
          && typeof season.name === 'string'
          && Number.isInteger(season.startYear)
          && Number.isInteger(season.endYear)
        )),
      'Customer public Season list'
    );
  });

  await runTest('Customer cannot access Admin Season API', async () => {
    const response = await listAdminSeasons(customerSession);
    assertResponse(response, 403, 'FORBIDDEN', null, 'Customer Admin Season API');
  });

  await runTest('Admin can access Admin Season API', async () => {
    const response = await listAdminSeasons(adminSession);
    assertResponse(
      response,
      200,
      null,
      (body) => body?.success === true
        && Array.isArray(body?.data?.items)
        && Number.isInteger(body?.data?.pagination?.page)
        && Number.isInteger(body?.data?.pagination?.totalItems),
      'Admin Season list'
    );
  });

  const createPath = '/admin/seasons';
  const csrfBody = {
    name: `${namePrefix} CSRF check`,
    description: runMarker,
    startYear: 2020,
    endYear: 2021,
  };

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
  await runTest('E2E Season name prefix is unused', async () => {
    const response = await listAdminSeasons(adminSession, prefixQuery.toString());
    assertResponse(
      response,
      200,
      null,
      (body) => body?.data?.pagination?.totalItems === 0,
      'Unique Season prefix check'
    );
  });

  const pageAName = `${namePrefix} Page A`;
  const pageBName = `${namePrefix} Page B`;
  const pageCName = `${namePrefix} Page C`;

  await runTest('Create rejects missing name', async () => {
    const response = await apiRequest('POST', createPath, {
      session: adminSession,
      body: {
        description: runMarker,
        startYear: 2020,
        endYear: 2021,
      },
    });
    assertResponse(response, 400, 'BAD_REQUEST', null, 'Missing Season name');
  });

  await runTest('Create rejects blank name', async () => {
    const response = await apiRequest('POST', createPath, {
      session: adminSession,
      body: {
        name: '   ',
        description: runMarker,
        startYear: 2020,
        endYear: 2021,
      },
    });
    assertResponse(response, 422, 'VALIDATION_ERROR', null, 'Blank Season name');
  });

  await runTest('Create rejects a name over 100 characters', async () => {
    const response = await apiRequest('POST', createPath, {
      session: adminSession,
      body: {
        name: `${namePrefix} ${'S'.repeat(101)}`,
        description: runMarker,
        startYear: 2020,
        endYear: 2021,
      },
    });
    assertResponse(response, 422, 'VALIDATION_ERROR', null, 'Overlong Season name');
  });

  await runTest('Create rejects client-supplied normalizedName', async () => {
    const response = await apiRequest('POST', createPath, {
      session: adminSession,
      body: {
        name: `${namePrefix} Normalized payload`,
        normalizedName: 'client-controlled',
        description: runMarker,
        startYear: 2020,
        endYear: 2021,
      },
    });
    assertResponse(response, 400, 'BAD_REQUEST', null, 'Client normalizedName');
  });

  await runTest('Create rejects a missing startYear', async () => {
    const response = await apiRequest('POST', createPath, {
      session: adminSession,
      body: {
        name: `${namePrefix} Missing startYear`,
        description: runMarker,
        endYear: 2021,
      },
    });
    assertResponse(response, 400, 'BAD_REQUEST', null, 'Missing startYear');
  });

  await runTest('Create rejects a missing endYear', async () => {
    const response = await apiRequest('POST', createPath, {
      session: adminSession,
      body: {
        name: `${namePrefix} Missing endYear`,
        description: runMarker,
        startYear: 2020,
      },
    });
    assertResponse(response, 400, 'BAD_REQUEST', null, 'Missing endYear');
  });

  await runTest('Create rejects a non-number startYear', async () => {
    const response = await apiRequest('POST', createPath, {
      session: adminSession,
      body: {
        name: `${namePrefix} String startYear`,
        description: runMarker,
        startYear: '2020',
        endYear: 2021,
      },
    });
    assertResponse(response, 400, 'BAD_REQUEST', null, 'String startYear');
  });

  await runTest('Create rejects a non-number endYear', async () => {
    const response = await apiRequest('POST', createPath, {
      session: adminSession,
      body: {
        name: `${namePrefix} String endYear`,
        description: runMarker,
        startYear: 2020,
        endYear: '2021',
      },
    });
    assertResponse(response, 400, 'BAD_REQUEST', null, 'String endYear');
  });

  await runTest('Create rejects startYear greater than endYear', async () => {
    const response = await apiRequest('POST', createPath, {
      session: adminSession,
      body: {
        name: `${namePrefix} Invalid range`,
        description: runMarker,
        startYear: 2022,
        endYear: 2021,
      },
    });
    assertResponse(response, 422, 'VALIDATION_ERROR', null, 'Invalid create year range');
  });

  const pageA = await createSeasonFixture(
    'Create accepts a valid Season',
    pageAName,
    2020,
    2021
  );
  const pageAId = pageA.id;
  await createSeasonFixture(
    'Create accepts a second Season',
    pageBName,
    2022,
    2023
  );
  await createSeasonFixture(
    'Create accepts an equal-year Season boundary',
    pageCName,
    2024,
    2024
  );

  await runTest('Update rejects client-supplied normalizedName', async () => {
    const response = await apiRequest('PATCH', `/admin/seasons/${pageAId}`, {
      session: adminSession,
      body: { normalizedName: 'client-controlled' },
    });
    assertResponse(response, 400, 'BAD_REQUEST', null, 'Update client normalizedName');
  });

  await runTest('Update rejects an empty body', async () => {
    const response = await apiRequest('PATCH', `/admin/seasons/${pageAId}`, {
      session: adminSession,
      body: {},
    });
    assertResponse(response, 422, 'VALIDATION_ERROR', null, 'Empty Season update');
  });

  await runTest('Update rejects a non-number year', async () => {
    const response = await apiRequest('PATCH', `/admin/seasons/${pageAId}`, {
      session: adminSession,
      body: { endYear: '2021' },
    });
    assertResponse(response, 400, 'BAD_REQUEST', null, 'String year update');
  });

  const pageQuery = (page, sortOrder = 'asc', limit = 2) => new URLSearchParams({
    keyword: `${namePrefix} Page`,
    page: String(page),
    limit: String(limit),
    sortBy: 'name',
    sortOrder,
  }).toString();

  await runTest('Admin list pagination page one', async () => {
    const response = await listAdminSeasons(adminSession, pageQuery(1));
    assertResponse(
      response,
      200,
      null,
      (body) => body?.data?.pagination?.page === 1
        && body.data.pagination.limit === 2
        && body.data.pagination.totalItems === 3
        && body.data.pagination.totalPages === 2
        && body.data.items.map((season) => season.name).join('|')
          === [pageAName, pageBName].join('|'),
      'Season pagination page one'
    );
  });

  await runTest('Admin list pagination page two', async () => {
    const response = await listAdminSeasons(adminSession, pageQuery(2));
    assertResponse(
      response,
      200,
      null,
      (body) => body?.data?.pagination?.page === 2
        && body.data.items.length === 1
        && body.data.items[0].name === pageCName,
      'Season pagination page two'
    );
  });

  await runTest('Admin list sorts descending by name', async () => {
    const response = await listAdminSeasons(adminSession, pageQuery(1, 'desc', 3));
    assertResponse(
      response,
      200,
      null,
      (body) => body?.data?.items?.map((season) => season.name).join('|')
        === [pageCName, pageBName, pageAName].join('|'),
      'Season descending sort'
    );
  });

  await runTest('Admin reads an existing Season', async () => {
    const response = await apiRequest('GET', `/admin/seasons/${pageAId}`, {
      session: adminSession,
      origin: null,
      includeCsrf: false,
    });
    assertResponse(
      response,
      200,
      null,
      (body) => body?.data?.season?.id === pageAId
        && Number.isInteger(body.data.season.productCount),
      'Read Season detail'
    );
  });

  await runTest('Admin receives 404 for a missing Season', async () => {
    const response = await apiRequest('GET', `/admin/seasons/${randomUUID()}`, {
      session: adminSession,
      origin: null,
      includeCsrf: false,
    });
    assertResponse(response, 404, 'SEASON_NOT_FOUND', null, 'Missing Season detail');
  });

  const updatedName = `${namePrefix} Page A Updated`;
  await runTest('Admin updates a Season', async () => {
    const response = await apiRequest('PATCH', `/admin/seasons/${pageAId}`, {
      session: adminSession,
      body: { name: updatedName, description: runMarker },
    });
    assertResponse(
      response,
      200,
      null,
      (body) => body?.data?.season?.name === updatedName,
      'Update Season'
    );
  });

  await runTest('Update accepts a valid partial year range', async () => {
    const response = await apiRequest('PATCH', `/admin/seasons/${pageAId}`, {
      session: adminSession,
      body: { startYear: 2021 },
    });
    assertResponse(
      response,
      200,
      null,
      (body) => body?.data?.season?.startYear === 2021
        && body.data.season.endYear === 2021,
      'Valid partial year update'
    );
  });

  await runTest('Update rejects an invalid merged year range', async () => {
    const response = await apiRequest('PATCH', `/admin/seasons/${pageAId}`, {
      session: adminSession,
      body: { startYear: 2022 },
    });
    assertResponse(response, 422, 'VALIDATION_ERROR', null, 'Invalid merged year range');
  });

  await runTest('Update rejects invalid data', async () => {
    const response = await apiRequest('PATCH', `/admin/seasons/${pageAId}`, {
      session: adminSession,
      body: { name: '   ' },
    });
    assertResponse(response, 422, 'VALIDATION_ERROR', null, 'Invalid Season update');
  });

  await runTest('Season can be made INACTIVE', async () => {
    const response = await apiRequest('PATCH', `/admin/seasons/${pageAId}/status`, {
      session: adminSession,
      body: { status: 'INACTIVE' },
    });
    assertResponse(
      response,
      200,
      null,
      (body) => body?.data?.season?.status === 'INACTIVE',
      'Deactivate Season'
    );
  });

  await runTest('Public list hides an INACTIVE Season', async () => {
    const response = await apiRequest('GET', '/seasons', {
      origin: null,
      includeCsrf: false,
    });
    assertResponse(
      response,
      200,
      null,
      (body) => !body?.data?.seasons?.some((season) => season.id === pageAId),
      'Public list inactive Season'
    );
  });

  await runTest('Season can be reactivated', async () => {
    const response = await apiRequest('PATCH', `/admin/seasons/${pageAId}/status`, {
      session: adminSession,
      body: { status: 'ACTIVE' },
    });
    assertResponse(
      response,
      200,
      null,
      (body) => body?.data?.season?.status === 'ACTIVE',
      'Reactivate Season'
    );
  });

  await runTest('Public list returns a reactivated Season', async () => {
    const response = await apiRequest('GET', '/seasons', {
      origin: null,
      includeCsrf: false,
    });
    assertResponse(
      response,
      200,
      null,
      (body) => body?.data?.seasons?.some((season) => season.id === pageAId),
      'Public list active Season'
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
      await cleanupSeasons(adminSession);
    } catch (error) {
      resultWithoutThrow(
        'All E2E-created Seasons are left INACTIVE',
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
  console.log(`E2E planned tests: ${plannedTests.length}.`);
  console.log(`E2E Season prefix: ${namePrefix}`);
  if (createdSeasons.size > 0) {
    console.log(`E2E-created Seasons retained: ${createdSeasons.size}; cleanup sets verified records INACTIVE.`);
    for (const season of createdSeasons.values()) {
      console.log(
        `E2E data: ${season.name} (${season.id}) ${season.startYear}-${season.endYear} status=${season.status}`
      );
    }
  } else {
    console.log('No E2E Season records were confirmed created.');
  }

  if (failed > 0 || skipped > 0) process.exitCode = 1;
}
