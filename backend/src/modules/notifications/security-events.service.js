import prisma from '../../config/prisma.js';
import { notificationEvents } from './notification-events.service.js';

const SECURITY_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_ACTIONS = ['ADMIN_LOGIN_FAILED', 'ADMIN_LOGIN_SUCCEEDED'];

function requestMetadata(request) {
  return {
    ip: typeof request?.ip === 'string' ? request.ip.slice(0, 64) : null,
    userAgent: typeof request?.get === 'function'
      ? (request.get('user-agent') ?? '').slice(0, 200) || null
      : null,
  };
}

async function createSecurityAlert({ eventKey, title, content, relatedEntityId = null }) {
  return notificationEvents.createAdminNotification({
    type: 'SECURITY',
    title,
    content,
    relatedEntityType: relatedEntityId ? 'ACCOUNT' : 'SECURITY_EVENT',
    relatedEntityId,
    eventKey,
  });
}

export async function recordAdminLoginAttempt({ account, success, request }) {
  if (account?.role !== 'ADMIN') return;

  const action = success ? 'ADMIN_LOGIN_SUCCEEDED' : 'ADMIN_LOGIN_FAILED';
  const auditResult = await notificationEvents.writeAuditLog({
    actorAccountId: account.id,
    actorNameSnapshot: account.fullName,
    action,
    entityType: 'ACCOUNT',
    entityId: account.id,
    entityLabelSnapshot: account.email,
    result: success ? 'SUCCESS' : 'FAILURE',
    reason: success ? null : 'Admin authentication failed.',
    metadata: requestMetadata(request),
  });

  if (success) return;

  try {
    const since = new Date(Date.now() - SECURITY_WINDOW_MS);
    const attempts = await prisma.auditLog.findMany({
      where: {
        entityType: 'ACCOUNT',
        entityId: account.id,
        action: { in: LOGIN_ACTIONS },
        createdAt: { gte: since },
      },
      select: { id: true, action: true, createdAt: true },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 5,
    });

    let consecutiveFailures = 0;
    for (const attempt of attempts) {
      if (attempt.action !== 'ADMIN_LOGIN_FAILED') break;
      consecutiveFailures += 1;
    }
    if (consecutiveFailures < 5) return;

    const lastSuccess = await prisma.auditLog.findFirst({
      where: {
        entityType: 'ACCOUNT',
        entityId: account.id,
        action: 'ADMIN_LOGIN_SUCCEEDED',
      },
      select: { id: true },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });

    await createSecurityAlert({
      eventKey: `SECURITY_ADMIN_LOGIN_FAILURE:${account.id}:${lastSuccess?.id ?? 'initial'}`,
      title: 'Cảnh báo đăng nhập Admin',
      content: 'Phát hiện ít nhất 5 lần đăng nhập Admin thất bại liên tiếp trong 10 phút.',
      relatedEntityId: account.id,
    });
  } catch (error) {
    console.error('Admin login security threshold could not be evaluated.', {
      errorName: error?.name ?? 'Error',
      errorCode: typeof error?.code === 'string' ? error.code : 'UNKNOWN',
      auditLogWritten: auditResult.created,
    });
  }
}

export async function recordForbiddenAccessAttempt(request, account = null) {
  await notificationEvents.writeAuditLog({
    actorAccountId: account?.id ?? null,
    actorNameSnapshot: account?.fullName ?? 'Guest',
    action: 'SECURITY_ACCESS_DENIED',
    entityType: 'API',
    entityLabelSnapshot: `${request?.method ?? 'UNKNOWN'} ${request?.baseUrl ?? ''}${request?.path ?? ''}`.slice(0, 200),
    result: 'FAILURE',
    reason: 'Request was rejected by backend role authorization.',
    metadata: requestMetadata(request),
  });

  try {
    const since = new Date(Date.now() - SECURITY_WINDOW_MS);
    const attempts = await prisma.auditLog.findMany({
      where: {
        action: 'SECURITY_ACCESS_DENIED',
        createdAt: { gte: since },
      },
      select: { id: true, createdAt: true },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: 100,
    });
    if (attempts.length < 5) return;

    const incidentKey = attempts[0].id;
    await createSecurityAlert({
      eventKey: `SECURITY_FORBIDDEN_ACCESS:${incidentKey}`,
      title: 'Cảnh báo truy cập trái quyền',
      content: 'Phát hiện ít nhất 5 lần truy cập bị từ chối trong 10 phút.',
    });
  } catch (error) {
    console.error('Forbidden-access security threshold could not be evaluated.', {
      errorName: error?.name ?? 'Error',
      errorCode: typeof error?.code === 'string' ? error.code : 'UNKNOWN',
    });
  }
}
