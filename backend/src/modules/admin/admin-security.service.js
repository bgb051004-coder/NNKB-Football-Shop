import prisma from '../../config/prisma.js';
import { querySessionStore } from '../../config/session.js';
import { AppError } from '../../utils/app-error.js';
import { notificationEvents } from '../notifications/notification-events.service.js';

const LOGIN_ACTIONS = ['ADMIN_LOGIN_SUCCEEDED', 'ADMIN_LOGIN_FAILED'];

// Prisma ignores user_sessions, so these queries go through the session pool.
const ACTIVE_SESSIONS_SQL = `
  FROM user_sessions AS s
  JOIN accounts AS a ON a.id::text = s.sess->>'accountId'
  WHERE s.expire > now()
`;

function paginationFor({ page, limit }, totalItems) {
  return { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) };
}

export async function listAdminLoginHistory(query) {
  const where = {
    action: { in: LOGIN_ACTIONS },
    ...(query.result ? { result: query.result } : {}),
  };
  const [totalItems, rows] = await prisma.$transaction([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      select: {
        id: true, actorAccountId: true, actorNameSnapshot: true,
        entityLabelSnapshot: true, result: true, metadata: true, createdAt: true,
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ]);

  return {
    items: rows.map((row) => ({
      id: row.id,
      accountId: row.actorAccountId,
      fullName: row.actorNameSnapshot,
      email: row.entityLabelSnapshot,
      result: row.result,
      ip: row.metadata?.ip ?? null,
      userAgent: row.metadata?.userAgent ?? null,
      createdAt: row.createdAt,
    })),
    pagination: paginationFor(query, totalItems),
  };
}

export async function listActiveSessions(query, currentSessionId) {
  const roleFilter = 'AND ($1::text IS NULL OR a.role::text = $1)';
  const role = query.role ?? null;
  const [counted, listed] = await Promise.all([
    querySessionStore(`SELECT COUNT(*)::int AS total ${ACTIVE_SESSIONS_SQL} ${roleFilter}`, [role]),
    querySessionStore(
      `SELECT right(s.sid, 8) AS id, a.id AS "accountId", a.full_name AS "fullName",
              a.email, a.role::text AS role, s.expire::timestamptz AS "expiresAt",
              s.sid = $2 AS "isCurrent"
       ${ACTIVE_SESSIONS_SQL} ${roleFilter}
       ORDER BY "isCurrent" DESC, s.expire DESC, s.sid ASC
       LIMIT $3 OFFSET $4`,
      [role, currentSessionId, query.limit, (query.page - 1) * query.limit]
    ),
  ]);

  return { items: listed.rows, pagination: paginationFor(query, counted.rows[0].total) };
}

export async function revokeSession(shortId, admin, currentSessionId) {
  const { rows } = await querySessionStore(
    `SELECT s.sid, a.id AS "accountId", a.email, a.role::text AS role
     ${ACTIVE_SESSIONS_SQL} AND right(s.sid, 8) = $1`,
    [shortId]
  );
  if (rows.length === 0) {
    throw new AppError(404, 'SESSION_NOT_FOUND', 'Session was not found.');
  }
  if (rows.some((row) => row.sid === currentSessionId)) {
    throw new AppError(409, 'CURRENT_SESSION', 'The session in use cannot be revoked.');
  }
  // Two sessions sharing their last 8 characters: never guess which one to end.
  if (rows.length > 1) {
    throw new AppError(409, 'SESSION_ID_AMBIGUOUS', 'More than one session matches this ID.');
  }

  const [session] = rows;
  const deleted = await querySessionStore('DELETE FROM user_sessions WHERE sid = $1', [session.sid]);
  if (deleted.rowCount === 0) {
    throw new AppError(404, 'SESSION_NOT_FOUND', 'Session was not found.');
  }

  await notificationEvents.writeAuditLog({
    actorAccountId: admin.id,
    actorNameSnapshot: admin.fullName,
    action: 'ADMIN_SESSION_REVOKED',
    entityType: 'SESSION',
    entityLabelSnapshot: session.email.slice(0, 200),
    result: 'SUCCESS',
    metadata: { sessionId: shortId, accountId: session.accountId, role: session.role },
  });
}
