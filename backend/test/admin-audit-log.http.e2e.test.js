import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { createHmac, randomUUID } from 'node:crypto';
import test, { after } from 'node:test';
import { inflateRawSync } from 'node:zlib';
import { loadDevelopmentEnvironment } from '../src/config/development-environment.js';

loadDevelopmentEnvironment();
const [{ default: app }, { default: prisma }, { closeSessionPool, querySessionStore }] = await Promise.all([
  import('../src/app.js'),
  import('../src/config/prisma.js'),
  import('../src/config/session.js'),
]);
const suffix = randomUUID();

function readZipEntry(zip, entryName) {
  const endSignature = Buffer.from([0x50, 0x4b, 0x05, 0x06]);
  const endOffset = zip.lastIndexOf(endSignature);
  assert.notEqual(endOffset, -1, 'ZIP end-of-central-directory record exists');
  const centralOffset = zip.readUInt32LE(endOffset + 16);
  const entryCount = zip.readUInt16LE(endOffset + 10);
  let cursor = centralOffset;
  for (let index = 0; index < entryCount; index += 1) {
    assert.equal(zip.readUInt32LE(cursor), 0x02014b50);
    const compressedSize = zip.readUInt32LE(cursor + 20);
    const nameLength = zip.readUInt16LE(cursor + 28);
    const extraLength = zip.readUInt16LE(cursor + 30);
    const commentLength = zip.readUInt16LE(cursor + 32);
    const localOffset = zip.readUInt32LE(cursor + 42);
    const name = zip.subarray(cursor + 46, cursor + 46 + nameLength).toString();
    if (name === entryName) {
      const localNameLength = zip.readUInt16LE(localOffset + 26);
      const localExtraLength = zip.readUInt16LE(localOffset + 28);
      const dataOffset = localOffset + 30 + localNameLength + localExtraLength;
      return inflateRawSync(zip.subarray(dataOffset, dataOffset + compressedSize)).toString();
    }
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  throw new Error('ZIP entry not found: ' + entryName);
}
const origin = process.env.FRONTEND_URL || 'http://localhost:5173';
const ids = { sessions: [] };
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

async function request(session, path) {
  const headers = { Origin: origin };
  if (session) headers.Cookie = session.cookie;
  const response = await fetch(baseUrl + path, { headers });
  const raw = await response.text();
  return { response, data: raw ? JSON.parse(raw) : null };
}

test('Admin AuditLog APIs enforce authorization, immutable detail reads, filtering and streamed XLSX export', async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = 'http://127.0.0.1:' + server.address().port;

  const [admin, customer] = await Promise.all([
    prisma.account.create({
      data: {
        fullName: 'Audit Log Admin ' + suffix.slice(0, 8),
        email: 'audit-admin-' + suffix + '@example.test',
        passwordHash: await bcrypt.hash('AdminPassword123', 4),
        role: 'ADMIN',
        status: 'ACTIVE',
      },
      select: { id: true },
    }),
    prisma.account.create({
      data: {
        fullName: 'Audit Log Customer',
        email: 'audit-customer-' + suffix + '@example.test',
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
  const audit = await prisma.auditLog.create({
    data: {
      actorAccountId: admin.id,
      actorNameSnapshot: 'Audit Log Admin ' + suffix.slice(0, 8),
      action: 'E2E_AUDIT_' + suffix.slice(0, 8),
      entityType: 'PRODUCT',
      entityId: randomUUID(),
      entityLabelSnapshot: 'NNKB Test Shirt ' + suffix.slice(0, 8),
      result: 'SUCCESS',
      oldData: { status: 'INACTIVE' },
      newData: { status: 'ACTIVE' },
      metadata: { testRun: suffix },
    },
    select: { id: true },
  });
  ids.auditLogIds = [audit.id];

  let result = await request(null, '/api/v1/admin/audit-logs');
  assert.equal(result.response.status, 401);

  result = await request(customerSession, '/api/v1/admin/audit-logs');
  assert.equal(result.response.status, 403);

  result = await request(adminSession, '/api/v1/admin/audit-logs?action=E2E_AUDIT_' + suffix.slice(0, 8) + '&limit=10');
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.items.length, 1);
  assert.equal(result.data.data.items[0].id, audit.id);
  assert.equal(result.data.data.items[0].actorNameSnapshot, 'Audit Log Admin ' + suffix.slice(0, 8));
  assert.equal(result.data.data.items[0].newData.status, 'ACTIVE');

  const beforeDetailRead = await prisma.auditLog.count({ where: { actorAccountId: admin.id } });
  result = await request(adminSession, '/api/v1/admin/audit-logs/' + audit.id);
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.data.auditLog.id, audit.id);
  assert.equal(result.data.data.auditLog.oldData.status, 'INACTIVE');
  const afterDetailRead = await prisma.auditLog.count({ where: { actorAccountId: admin.id } });
  assert.equal(afterDetailRead, beforeDetailRead);

  result = await request(customerSession, '/api/v1/admin/audit-logs/' + audit.id);
  assert.equal(result.response.status, 403);

  const exportResponse = await fetch(
    baseUrl + '/api/v1/admin/audit-logs/export?action=E2E_AUDIT_' + suffix.slice(0, 8),
    { headers: { Origin: origin, Cookie: adminSession.cookie } }
  );
  assert.equal(exportResponse.status, 200);
  assert.match(exportResponse.headers.get('content-type') || '', /spreadsheetml\.sheet/);
  assert.match(exportResponse.headers.get('content-disposition') || '', /^attachment; filename="admin-audit-log_\d{8}_\d{6}\.xlsx"$/);
  const workbook = Buffer.from(await exportResponse.arrayBuffer());
  assert.equal(workbook.readUInt32LE(0), 0x04034b50);
  assert.equal(workbook.length > 500, true);

  const worksheet = readZipEntry(workbook, 'xl/worksheets/sheet1.xml');
  assert.match(worksheet, /Audit Log Admin/);
  assert.match(worksheet, /E2E_AUDIT_/);
  assert.match(worksheet, /Nguyên nhân thất bại/);


  for (const format of ['json', 'xml']) {
    const response = await fetch(
      baseUrl + '/api/v1/admin/audit-logs/export?action=E2E_AUDIT_' + suffix.slice(0, 8) + '&format=' + format,
      { headers: { Origin: origin, Cookie: adminSession.cookie } }
    );
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-disposition') || '', new RegExp('\\\\.' + format + '"
  for (let attempt = 0; attempt < 20 && !exportAudit; attempt += 1) {
    exportAudit = await prisma.auditLog.findFirst({
      where: {
        actorAccountId: admin.id,
        action: 'ADMIN_AUDIT_LOG_EXPORTED',
        entityType: 'AUDIT_LOG',
      },
      orderBy: { createdAt: 'desc' },
    });
    if (!exportAudit) await new Promise((resolve) => setTimeout(resolve, 25));
  }
  assert.ok(exportAudit);
  assert.equal(exportAudit.result, 'SUCCESS');
  assert.equal(exportAudit.metadata.recordCount, 1);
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
    if (ids.accounts?.length) {
      await prisma.auditLog.deleteMany({ where: { actorAccountId: { in: ids.accounts } } });
      await prisma.account.deleteMany({ where: { id: { in: ids.accounts } } });
    }
  } finally {
    await closeSessionPool();
    await prisma.$disconnect();
  }
});
));
    const body = await response.text();
    if (format === 'json') {
      const rows = JSON.parse(body);
      assert.equal(rows.length, 1);
      assert.equal(rows[0].action, 'E2E_AUDIT_' + suffix.slice(0, 8));
    } else {
      assert.match(response.headers.get('content-type') || '', /application\\/xml/);
      assert.match(body, /<auditLogs>/);
      assert.match(body, /<action>E2E_AUDIT_/);
      assert.match(body, /<oldData>.*INACTIVE.*<\\/oldData>/);
    }
  }

  let exportAudit = null;
  for (let attempt = 0; attempt < 20 && !exportAudit; attempt += 1) {
    exportAudit = await prisma.auditLog.findFirst({
      where: {
        actorAccountId: admin.id,
        action: 'ADMIN_AUDIT_LOG_EXPORTED',
        entityType: 'AUDIT_LOG',
      },
      orderBy: { createdAt: 'desc' },
    });
    if (!exportAudit) await new Promise((resolve) => setTimeout(resolve, 25));
  }
  assert.ok(exportAudit);
  assert.equal(exportAudit.result, 'SUCCESS');
  assert.equal(exportAudit.metadata.recordCount, 1);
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
    if (ids.accounts?.length) {
      await prisma.auditLog.deleteMany({ where: { actorAccountId: { in: ids.accounts } } });
      await prisma.account.deleteMany({ where: { id: { in: ids.accounts } } });
    }
  } finally {
    await closeSessionPool();
    await prisma.$disconnect();
  }
});
