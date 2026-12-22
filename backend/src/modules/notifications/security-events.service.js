import { randomUUID } from 'node:crypto';
import prisma from '../../config/prisma.js';
import { notificationEvents } from './notification-events.service.js';

const SECURITY_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_ACTIONS = ['ADMIN_LOGIN_FAILED', 'ADMIN_LOGIN_SUCCEEDED'];
const loginFailureWindows = new Map();
let forbiddenAccessWindow = { attempts: [], incidentId: null };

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

  if (success) {
    loginFailureWindows.delete(account.id);
    return;
  }

  const now = Date.now();
  const windowState = loginFailureWindows.get(account.id) ?? {
    attempts: [],
    incidentId: randomUUID(),
  };
  windowState.attempts = windowState.attempts.filter(
    (timestamp) => now - timestamp <= SECURITY_WINDOW_MS
  );
  if (windowState.attempts.length === 0) windowState.incidentId = randomUUID();
  windowState.attempts.push(now);
  loginFailureWindows.set(account.id, windowState);

  if (windowState.attempts.length >= 5) {
    await createSecurityAlert({
      eventKey: `SECURITY_ADMIN_LOGIN_FAILURE:${account.id}:${windowState.incidentId}`,
      title: 'Cảnh báo đăng nhập Admin',
      content: 'Phát hiện ít nhất 5 lần đăng nhập Admin thất bại liên tiếp trong 10 phút.',
      relatedEntityId: account.id,
    });
  }

  if (!auditResult.created) {
    console.error('Admin login attempt was counted for security alerting but its AuditLog could not be persisted.', {
      accountId: account.id,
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

  const now = Date.now();
  forbiddenAccessWindow.attempts = forbiddenAccessWindow.attempts.filter(
    (timestamp) => now - timestamp <= SECURITY_WINDOW_MS
  );
  if (forbiddenAccessWindow.attempts.length === 0) {
    forbiddenAccessWindow.incidentId = randomUUID();
  }
  forbiddenAccessWindow.attempts.push(now);

  if (forbiddenAccessWindow.attempts.length >= 5) {
    await createSecurityAlert({
      eventKey: `SECURITY_FORBIDDEN_ACCESS:${forbiddenAccessWindow.incidentId}`,
      title: 'Cảnh báo truy cập trái quyền',
      content: 'Phát hiện ít nhất 5 lần truy cập bị từ chối trong 10 phút.',
    });
  }
}
