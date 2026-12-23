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
const runMarker = `E2E_HTTP_E2E_RUN:${runId}`;
const createdCategories = new Map();
const results = new Map();
const plannedTests = [
  'Guest public Category list and response structure',
  'Guest Admin Category API returns 401',
  'Admin login',
  'Customer login',
  'Customer cannot access Admin Category API',
  'Admin can access Admin Category API',
  'Mutation without CSRF token is rejected',
  'Mutation with invalid CSRF token is rejected',
  'Mutation from untrusted Origin is rejected',
  'E2E Category name prefix is unused',
  'Create rejects missing name',
  'Create rejects blank name',
  'Create rejects name over 100 characters',
  'Create rejects client-supplied normalizedName',
  'Create accepts valid Category',
  'Create rejects exact duplicate name',
  'Create accepts second Category',
  'Create accepts third Category',
  'Create accepts Vietnamese normalization fixture',
  'Create rejects normalized duplicate name',
  'Admin list pagination page one',
  'Admin list pagination page two',
  'Admin list sorts descending by name',
  'Admin reads an existing Category',
  'Admin receives 404 for missing Category',
  'Admin updates a Category',
  'Update rejects a name used by another Category',
  'Update returns 404 for missing Category',
  'Update rejects invalid data',
  'Category can be made INACTIVE',
  'Public list hides INACTIVE Category',
  'Category can be reactivated',
  'Public list returns reactivated Category',
  'All E2E-created Categories are left INACTIVE',
  'Temporary Admin session is logged out',
  'Temporary Customer session is logged out',
];

class E2EAbort extends Error {}

function record(name, passed, detail = '') {
  results.set(name, passed);
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`);
  if (!passed) {
    throw new E2EAbort(name);
  }
}

function responseCode(response) {
  return response.body?.error?.code;
}

function verifyResponse(name, response, status, code, predicate) {
  const actualCode = responseCode(response);
  const passed = response.status === status
    && (!code || actualCode === code)
    && (!predicate || predicate(response.body));
  const detail = passed
    ? ''
    : `HTTP ${response.status}${actualCode ? ` ${actualCode}` : ''}`;
  record(name, passed, detail);
  return response.body;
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
        if (character.codePointAt(0) >= 0x20) {
          password += character;
        }
      }
    };

    const onError = () => finish(new Error('Terminal input failed.'));
    input.on('data', onData);
    input.once('error', onError);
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
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (origin) {
    headers.Origin = origin;
  }
  if (session?.cookie) {
    headers.Cookie = session.cookie;
  }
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
  } catch {
    throw new Error('Local HTTP request failed.');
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
    && path === '/admin/categories'
    && typeof responseBody?.data?.category?.id === 'string'
  ) {
    const category = responseBody.data.category;
    createdCategories.set(category.id, {
      id: category.id,
      name: category.name,
    });
  }

  return { status: response.status, body: responseBody };
}

async function requestForTest(name, method, path, options, status, code, predicate) {
  let response;
  try {
    response = await apiRequest(method, path, options);
  } catch {
    record(name, false, 'request failed');
  }
  return verifyResponse(name, response, status, code, predicate);
}

async function refreshCsrfToken(session) {
  const response = await apiRequest('GET', '/auth/csrf', {
    session,
    origin: null,
    includeCsrf: false,
  });
  if (
    response.status !== 200
    || typeof response.body?.data?.csrfToken !== 'string'
    || typeof session.cookie !== 'string'
    || session.cookie.length === 0
  ) {
    throw new Error('Could not establish a CSRF-bound test session.');
  }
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

async function preflightDatabase() {
  const identity = loadDevelopmentEnvironment();
  if (identity !== DEVELOPMENT_DATABASE_IDENTITY) {
    throw new Error('Development guard rejected the database target.');
  }
  frontendOrigin = new URL(
    process.env.FRONTEND_URL || 'http://localhost:5173'
  ).origin;

  const { default: prisma } = await import('../src/config/prisma.js');
  try {
    const rows = await prisma.$queryRaw`
      SELECT current_database() AS database_name, current_user AS database_user
    `;
    if (
      rows[0]?.database_name !== expectedDatabase
      || rows[0]?.database_user !== expectedDatabaseUser
    ) {
      throw new Error('Connected PostgreSQL identity is not the approved Dev target.');
    }
    console.log('Preflight: Dev database identity verified.');
  } finally {
    await prisma.$disconnect();
  }
}

async function listAdminCategories(session, query = '') {
  return apiRequest(
    'GET',
    `/admin/categories${query ? `?${query}` : ''}`,
    { session, origin: null, includeCsrf: false }
  );
}

async function cleanupCategories(adminSession) {
  const candidates = new Map(createdCategories);
  let listSucceeded = false;
  try {
    const query = new URLSearchParams({
      keyword: namePrefix,
      page: '1',
      limit: '100',
      sortBy: 'name',
      sortOrder: 'asc',
    });
    const response = await listAdminCategories(adminSession, query.toString());
    if (response.status === 200 && Array.isArray(response.body?.data?.items)) {
      listSucceeded = true;
      for (const category of response.body.data.items) {
        if (
          typeof category.name === 'string'
          && category.name.startsWith(namePrefix)
          && category.description === runMarker
          && typeof category.id === 'string'
        ) {
          candidates.set(category.id, { id: category.id, name: category.name });
        }
      }
    }
  } catch {
    listSucceeded = false;
  }

  let cleanupPassed = listSucceeded;
  if (candidates.size > 0) {
    try {
      await refreshCsrfToken(adminSession);
    } catch {
      cleanupPassed = false;
    }
  }

  for (const category of candidates.values()) {
    let response;
    try {
      response = await apiRequest(
        'PATCH',
        `/admin/categories/${category.id}/status`,
        { session: adminSession, body: { status: 'INACTIVE' } }
      );
    } catch {
      response = null;
    }

    const inactive = response?.status === 200
      && response.body?.data?.category?.status === 'INACTIVE';
    if (!inactive) {
      cleanupPassed = false;
      console.log(
        `Cleanup issue: E2E Category ${category.id} was not confirmed INACTIVE.`
      );
    }
  }

  const testName = 'All E2E-created Categories are left INACTIVE';
  results.set(testName, cleanupPassed);
  console.log(
    `${cleanupPassed ? 'PASS' : 'FAIL'} ${testName}${cleanupPassed ? '' : ' (review E2E cleanup status)'}`
  );
}

async function logoutTestSession(label, session) {
  if (!session?.cookie) return;
  const testName = `Temporary ${label} session is logged out`;
  try {
    if (!session.csrfToken) {
      await refreshCsrfToken(session);
    }
    const response = await apiRequest('POST', '/auth/logout', { session });
    const passed = response.status === 204;
    results.set(testName, passed);
    console.log(`${passed ? 'PASS' : 'FAIL'} ${testName}${passed ? '' : ` (HTTP ${response.status})`}`);
  } catch {
    results.set(testName, false);
    console.log(`FAIL ${testName} (request failed)`);
  }
}

let adminSession;
let customerSession;
let adminPassword = '';
let customerPassword = '';
let preflightPassed = false;

try {
  await preflightDatabase();
  preflightPassed = true;

  const publicResponse = await apiRequest('GET', '/categories', {
    origin: null,
    includeCsrf: false,
  });
  const publicShapeValid = publicResponse.status === 200
    && publicResponse.body?.success === true
    && Array.isArray(publicResponse.body?.data?.categories)
    && publicResponse.body.data.categories.every((category) => (
      typeof category.id === 'string' && typeof category.name === 'string'
    ));
  record(
    'Guest public Category list and response structure',
    publicShapeValid,
    publicShapeValid ? '' : `HTTP ${publicResponse.status}`
  );

  const guestAdminResponse = await apiRequest('GET', '/admin/categories', {
    origin: null,
    includeCsrf: false,
  });
  verifyResponse(
    'Guest Admin Category API returns 401',
    guestAdminResponse,
    401,
    'UNAUTHENTICATED'
  );

  adminPassword = await readHiddenPassword('Admin password (hidden): ');
  adminSession = { cookie: '', csrfToken: '' };
  const adminLogin = await loginAccount(
    'admin@nnkb.test',
    adminPassword,
    'ADMIN',
    adminSession
  );
  record(
    'Admin login',
    adminLogin.passed,
    adminLogin.passed
      ? ''
      : `HTTP ${adminLogin.response.status}${responseCode(adminLogin.response) ? ` ${responseCode(adminLogin.response)}` : ''}`
  );
  if (!adminLogin.passed) throw new E2EAbort('Admin login failed.');
  adminPassword = '';
  await refreshCsrfToken(adminSession);

  customerPassword = await readHiddenPassword('Customer password (hidden): ');
  customerSession = { cookie: '', csrfToken: '' };
  const customerLogin = await loginAccount(
    'customer.test@nnkb.test',
    customerPassword,
    'CUSTOMER',
    customerSession
  );
  record(
    'Customer login',
    customerLogin.passed,
    customerLogin.passed
      ? ''
      : `HTTP ${customerLogin.response.status}${responseCode(customerLogin.response) ? ` ${responseCode(customerLogin.response)}` : ''}`
  );
  if (!customerLogin.passed) throw new E2EAbort('Customer login failed.');
  customerPassword = '';
  await refreshCsrfToken(customerSession);

  const customerAdminResponse = await listAdminCategories(customerSession);
  verifyResponse(
    'Customer cannot access Admin Category API',
    customerAdminResponse,
    403,
    'FORBIDDEN'
  );

  const adminListResponse = await listAdminCategories(adminSession);
  verifyResponse(
    'Admin can access Admin Category API',
    adminListResponse,
    200,
    null,
    (body) => body?.success === true
      && Array.isArray(body?.data?.items)
      && Number.isInteger(body?.data?.pagination?.page)
      && Number.isInteger(body?.data?.pagination?.totalItems)
  );

  const csrfPath = '/admin/categories';
  const csrfBody = { name: `${namePrefix} CSRF check`, description: runMarker };
  await requestForTest(
    'Mutation without CSRF token is rejected',
    'POST',
    csrfPath,
    { session: adminSession, body: csrfBody, includeCsrf: false },
    403,
    'CSRF_TOKEN_INVALID'
  );
  await requestForTest(
    'Mutation with invalid CSRF token is rejected',
    'POST',
    csrfPath,
    { session: adminSession, body: csrfBody, csrfToken: 'invalid-e2e-token' },
    403,
    'CSRF_TOKEN_INVALID'
  );
  await requestForTest(
    'Mutation from untrusted Origin is rejected',
    'POST',
    csrfPath,
    {
      session: adminSession,
      body: csrfBody,
      origin: 'https://attacker.invalid',
    },
    403,
    'ORIGIN_NOT_ALLOWED'
  );

  const prefixQuery = new URLSearchParams({
    keyword: namePrefix,
    page: '1',
    limit: '100',
    sortBy: 'name',
    sortOrder: 'asc',
  });
  const prefixResponse = await listAdminCategories(
    adminSession,
    prefixQuery.toString()
  );
  const prefixUnused = prefixResponse.status === 200
    && prefixResponse.body?.data?.pagination?.totalItems === 0;
  record(
    'E2E Category name prefix is unused',
    prefixUnused,
    prefixUnused ? '' : `HTTP ${prefixResponse.status}`
  );

  const testDescription = runMarker;
  const createPath = '/admin/categories';
  const pageAName = `${namePrefix} Page A`;
  const pageBName = `${namePrefix} Page B`;
  const pageCName = `${namePrefix} Page C`;
  const normalizedName = `${namePrefix} Áo Đấu`;

  await requestForTest(
    'Create rejects missing name',
    'POST',
    createPath,
    { session: adminSession, body: { description: testDescription } },
    400,
    'BAD_REQUEST'
  );
  await requestForTest(
    'Create rejects blank name',
    'POST',
    createPath,
    { session: adminSession, body: { name: '   ', description: testDescription } },
    422,
    'VALIDATION_ERROR'
  );
  await requestForTest(
    'Create rejects name over 100 characters',
    'POST',
    createPath,
    { session: adminSession, body: { name: 'A'.repeat(101), description: testDescription } },
    422,
    'VALIDATION_ERROR'
  );
  await requestForTest(
    'Create rejects client-supplied normalizedName',
    'POST',
    createPath,
    {
      session: adminSession,
      body: {
        name: `${namePrefix} Normalized payload`,
        normalizedName: 'client-controlled',
        description: testDescription,
      },
    },
    400,
    'BAD_REQUEST'
  );

  const createdA = await requestForTest(
    'Create accepts valid Category',
    'POST',
    createPath,
    { session: adminSession, body: { name: pageAName, description: testDescription } },
    201,
    null,
    (body) => typeof body?.data?.category?.id === 'string'
      && body.data.category.status === 'ACTIVE'
  );
  const pageAId = createdA?.data?.category?.id;
  if (!pageAId) throw new E2EAbort('Required test Category was not created.');

  await requestForTest(
    'Create rejects exact duplicate name',
    'POST',
    createPath,
    { session: adminSession, body: { name: pageAName, description: testDescription } },
    409,
    'CATEGORY_NAME_CONFLICT'
  );

  const createdB = await requestForTest(
    'Create accepts second Category',
    'POST',
    createPath,
    { session: adminSession, body: { name: pageBName, description: testDescription } },
    201,
    null,
    (body) => typeof body?.data?.category?.id === 'string'
  );
  const pageBId = createdB?.data?.category?.id;
  if (!pageBId) throw new E2EAbort('Required test Category was not created.');

  const createdC = await requestForTest(
    'Create accepts third Category',
    'POST',
    createPath,
    { session: adminSession, body: { name: pageCName, description: testDescription } },
    201,
    null,
    (body) => typeof body?.data?.category?.id === 'string'
  );
  if (!createdC?.data?.category?.id) {
    throw new E2EAbort('Required test Category was not created.');
  }

  const createdNormalized = await requestForTest(
    'Create accepts Vietnamese normalization fixture',
    'POST',
    createPath,
    { session: adminSession, body: { name: normalizedName, description: testDescription } },
    201,
    null,
    (body) => typeof body?.data?.category?.id === 'string'
  );
  if (!createdNormalized?.data?.category?.id) {
    throw new E2EAbort('Required normalization fixture was not created.');
  }
  await requestForTest(
    'Create rejects normalized duplicate name',
    'POST',
    createPath,
    {
      session: adminSession,
      body: {
        name: `${namePrefix.toLowerCase()} ao dau`,
        description: testDescription,
      },
    },
    409,
    'CATEGORY_NAME_CONFLICT'
  );

  const pageQuery = (page, sortOrder = 'asc', limit = 2) => new URLSearchParams({
    keyword: `${namePrefix} Page`,
    page: String(page),
    limit: String(limit),
    sortBy: 'name',
    sortOrder,
  }).toString();
  const pageOne = await listAdminCategories(adminSession, pageQuery(1));
  verifyResponse(
    'Admin list pagination page one',
    pageOne,
    200,
    null,
    (body) => body?.data?.pagination?.page === 1
      && body.data.pagination.limit === 2
      && body.data.pagination.totalItems === 3
      && body.data.pagination.totalPages === 2
      && body.data.items.map((item) => item.name).join('|')
        === [pageAName, pageBName].join('|')
  );
  const pageTwo = await listAdminCategories(adminSession, pageQuery(2));
  verifyResponse(
    'Admin list pagination page two',
    pageTwo,
    200,
    null,
    (body) => body?.data?.pagination?.page === 2
      && body.data.items.length === 1
      && body.data.items[0].name === pageCName
  );
  const descending = await listAdminCategories(
    adminSession,
    pageQuery(1, 'desc', 3)
  );
  verifyResponse(
    'Admin list sorts descending by name',
    descending,
    200,
    null,
    (body) => body?.data?.items?.map((item) => item.name).join('|')
      === [pageCName, pageBName, pageAName].join('|')
  );

  const detailResponse = await apiRequest(
    'GET',
    `/admin/categories/${pageAId}`,
    { session: adminSession, origin: null, includeCsrf: false }
  );
  verifyResponse(
    'Admin reads an existing Category',
    detailResponse,
    200,
    null,
    (body) => body?.data?.category?.id === pageAId
      && Number.isInteger(body.data.category.productCount)
  );

  const missingId = randomUUID();
  await requestForTest(
    'Admin receives 404 for missing Category',
    'GET',
    `/admin/categories/${missingId}`,
    { session: adminSession, origin: null, includeCsrf: false },
    404,
    'CATEGORY_NOT_FOUND'
  );

  const updatedName = `${namePrefix} Page A Updated`;
  await requestForTest(
    'Admin updates a Category',
    'PATCH',
    `/admin/categories/${pageAId}`,
    {
      session: adminSession,
      body: { name: updatedName, description: testDescription },
    },
    200,
    null,
    (body) => body?.data?.category?.name === updatedName
  );
  await requestForTest(
    'Update rejects a name used by another Category',
    'PATCH',
    `/admin/categories/${pageAId}`,
    { session: adminSession, body: { name: pageBName } },
    409,
    'CATEGORY_NAME_CONFLICT'
  );
  await requestForTest(
    'Update returns 404 for missing Category',
    'PATCH',
    `/admin/categories/${randomUUID()}`,
    { session: adminSession, body: { name: `${namePrefix} Missing update` } },
    404,
    'CATEGORY_NOT_FOUND'
  );
  await requestForTest(
    'Update rejects invalid data',
    'PATCH',
    `/admin/categories/${pageAId}`,
    { session: adminSession, body: { name: '   ' } },
    422,
    'VALIDATION_ERROR'
  );

  await requestForTest(
    'Category can be made INACTIVE',
    'PATCH',
    `/admin/categories/${pageAId}/status`,
    { session: adminSession, body: { status: 'INACTIVE' } },
    200,
    null,
    (body) => body?.data?.category?.status === 'INACTIVE'
  );
  const inactivePublicResponse = await apiRequest('GET', '/categories', {
    origin: null,
    includeCsrf: false,
  });
  verifyResponse(
    'Public list hides INACTIVE Category',
    inactivePublicResponse,
    200,
    null,
    (body) => !body?.data?.categories?.some((category) => category.id === pageAId)
  );
  await requestForTest(
    'Category can be reactivated',
    'PATCH',
    `/admin/categories/${pageAId}/status`,
    { session: adminSession, body: { status: 'ACTIVE' } },
    200,
    null,
    (body) => body?.data?.category?.status === 'ACTIVE'
  );
  const activePublicResponse = await apiRequest('GET', '/categories', {
    origin: null,
    includeCsrf: false,
  });
  verifyResponse(
    'Public list returns reactivated Category',
    activePublicResponse,
    200,
    null,
    (body) => body?.data?.categories?.some((category) => category.id === pageAId)
  );
} catch (error) {
  if (!(error instanceof E2EAbort)) {
    const errorName = typeof error?.name === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(error.name)
    ? error.name
    : 'Error';
  console.log(`E2E stopped safely (${errorName}).`);
  }
} finally {
  adminPassword = '';
  customerPassword = '';

  if (preflightPassed && adminSession) {
    await cleanupCategories(adminSession);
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
  console.log(`E2E Category prefix: ${namePrefix}`);
  if (createdCategories.size > 0) {
    console.log(`E2E-created Category records retained: ${createdCategories.size}; cleanup sets them INACTIVE.`);
    for (const category of createdCategories.values()) {
      console.log(`E2E data: ${category.name} (${category.id})`);
    }
  } else {
    console.log('No E2E Category records were confirmed created.');
  }

  if (failed > 0 || skipped > 0) {
    process.exitCode = 1;
  }
}
