import { randomUUID } from 'node:crypto';
import { notificationEvents } from './notification-events.service.js';

const SECURITY_WINDOW_MS = 10 * 60 * 1000;
const CRITICAL_FAILURE_WINDOW_MS = 5 * 60 * 1000;

function requestMetadata(request) {
  return {
    ip: typeof request?.ip === 'string' ? request.ip.slice(0, 64) : null,
    userAgent: typeof request?.get === 'function'
      ? (request.get('user-agent') ?? '').slice(0, 200) || null
      : null,
  };
}

function criticalFunctionForRequest(request) {
  const path = request?.originalUrl?.split('?')[0] ?? request?.path ?? '';
  if (path.startsWith('/api/v1/orders')) return 'CHECKOUT';
  if (path.startsWith('/api/v1/admin/orders')) return 'ADMIN_ORDER';
  if (
    path.includes('/stock')
    || path.startsWith('/api/v1/admin/inventory')
  ) return 'INVENTORY';
  return null;
}

export function createSecurityEventRecorder({
  notificationWriter,
  logger = console,
  now = () => Date.now(),
  createId = randomUUID,
} = {}) {
  if (
    !notificationWriter?.writeAuditLog
    || !notificationWriter?.createAdminNotification
  ) {
    throw new TypeError('Security event recorder requires AuditLog and Admin Notification writers.');
  }

  const loginFailureWindows = new Map();
  let forbiddenAccessWindow = {
    attempts: [],
    incidentId: null,
    alerted: false,
  };
  const criticalFailureWindows = new Map();

  async function createSecurityAlert({
    eventKey,
    title,
    content,
    relatedEntityId = null,
    relatedEntityType = 'SECURITY_EVENT',
  }) {
    return notificationWriter.createAdminNotification({
      type: 'SECURITY',
      title,
      content,
      relatedEntityType,
      relatedEntityId,
      eventKey,
    });
  }

  async function recordAdminLoginAttempt({ account, success, request }) {
    if (account?.role !== 'ADMIN') return;

    const action = success ? 'ADMIN_LOGIN_SUCCEEDED' : 'ADMIN_LOGIN_FAILED';
    let auditResult = { created: false, failed: true, auditLog: null };
    try {
      auditResult = await notificationWriter.writeAuditLog({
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
    } catch (error) {
      logger.error('Admin login AuditLog writer threw unexpectedly.', {
        errorName: typeof error?.name === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(error.name)
          ? error.name
          : 'Error',
        errorCode: typeof error?.code === 'string' && /^[A-Z0-9_]{1,80}$/.test(error.code)
          ? error.code
          : 'UNKNOWN',
      });
    }

    if (success) {
      loginFailureWindows.delete(account.id);
      return;
    }

    const currentTime = now();
    const windowState = loginFailureWindows.get(account.id) ?? {
      attempts: [],
      incidentId: createId(),
      alerted: false,
    };
    windowState.attempts = windowState.attempts.filter(
      (timestamp) => currentTime - timestamp <= SECURITY_WINDOW_MS
    );
    if (windowState.attempts.length === 0) {
      windowState.incidentId = createId();
      windowState.alerted = false;
    }
    windowState.attempts.push(currentTime);
    loginFailureWindows.set(account.id, windowState);

    if (windowState.attempts.length >= 5 && !windowState.alerted) {
      try {
        const alertResult = await createSecurityAlert({
          eventKey: `SECURITY_ADMIN_LOGIN_FAILURE:${account.id}:${windowState.incidentId}`,
          title: 'Cảnh báo đăng nhập Admin',
          content: 'Mức độ: Cảnh báo. Phát hiện ít nhất 5 lần đăng nhập Admin thất bại liên tiếp trong 10 phút.',
          relatedEntityId: auditResult.auditLog?.id ?? null,
          relatedEntityType: 'AUDIT_LOG',
        });
        windowState.alerted = !alertResult?.failed;
      } catch (error) {
        logger.error('Admin login security notification writer threw unexpectedly.', {
          errorName: typeof error?.name === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(error.name)
            ? error.name
            : 'Error',
          errorCode: typeof error?.code === 'string' && /^[A-Z0-9_]{1,80}$/.test(error.code)
            ? error.code
            : 'UNKNOWN',
        });
      }
    }

    if (!auditResult?.created) {
      logger.error('Admin login attempt was counted for security alerting but its AuditLog could not be persisted.');
    }
  }

  async function recordForbiddenAccessAttempt(request, account = null) {
    const auditResult = await notificationWriter.writeAuditLog({
      actorAccountId: account?.id ?? null,
      actorNameSnapshot: account?.fullName ?? 'Guest',
      action: 'SECURITY_ACCESS_DENIED',
      entityType: 'API',
      entityLabelSnapshot: `${request?.method ?? 'UNKNOWN'} ${request?.baseUrl ?? ''}${request?.path ?? ''}`.slice(0, 200),
      result: 'FAILURE',
      reason: 'Request was rejected by backend role authorization.',
      metadata: requestMetadata(request),
    });

    const currentTime = now();
    forbiddenAccessWindow.attempts = forbiddenAccessWindow.attempts.filter(
      (timestamp) => currentTime - timestamp <= SECURITY_WINDOW_MS
    );
    if (forbiddenAccessWindow.attempts.length === 0) {
      forbiddenAccessWindow.incidentId = createId();
      forbiddenAccessWindow.alerted = false;
    }
    forbiddenAccessWindow.attempts.push(currentTime);

    if (forbiddenAccessWindow.attempts.length >= 5 && !forbiddenAccessWindow.alerted) {
      const alertResult = await createSecurityAlert({
        eventKey: `SECURITY_FORBIDDEN_ACCESS:${forbiddenAccessWindow.incidentId}`,
        title: 'Cảnh báo truy cập trái quyền',
        content: 'Mức độ: Cảnh báo. Phát hiện ít nhất 5 lần truy cập bị từ chối trong 10 phút.',
        relatedEntityId: auditResult.auditLog?.id ?? null,
        relatedEntityType: 'AUDIT_LOG',
      });
      forbiddenAccessWindow.alerted = !alertResult?.failed;
    }
  }

  function recordAuthorizedAccessSuccess() {
    forbiddenAccessWindow = {
      attempts: [],
      incidentId: null,
      alerted: false,
    };
  }

  function recordCriticalSystemSuccess(request) {
    const functionKey = criticalFunctionForRequest(request);
    if (!functionKey) return;
    for (const key of criticalFailureWindows.keys()) {
      if (key.startsWith(`${functionKey}:`)) {
        criticalFailureWindows.delete(key);
      }
    }
  }

  async function recordCriticalSystemFailure(request, error) {
    const functionKey = criticalFunctionForRequest(request);
    const status = Number(error?.status ?? error?.statusCode ?? 500);
    if (!functionKey || status < 500) return;

    const errorCode = typeof error?.code === 'string'
      && /^[A-Z0-9_]{1,80}$/.test(error.code)
      ? error.code
      : 'INTERNAL_SERVER_ERROR';
    const key = `${functionKey}:${errorCode}`;
    const currentTime = now();
    const current = criticalFailureWindows.get(key) ?? {
      attempts: [],
      incidentId: createId(),
      alerted: false,
    };
    current.attempts = current.attempts.filter(
      (timestamp) => currentTime - timestamp <= CRITICAL_FAILURE_WINDOW_MS
    );
    if (current.attempts.length === 0) {
      current.incidentId = createId();
      current.alerted = false;
    }
    current.attempts.push(currentTime);
    criticalFailureWindows.set(key, current);

    if (current.attempts.length < 3 || current.alerted) return;

    const alertResult = await notificationWriter.createAdminNotification({
      type: 'SYSTEM',
      title: 'Cảnh báo lỗi chức năng quan trọng',
      content: `Chức năng ${functionKey} ghi nhận ít nhất 3 lỗi kỹ thuật cùng loại trong 5 phút. Mã lỗi: ${errorCode}.`,
      relatedEntityType: 'SYSTEM',
      eventKey: `SYSTEM_FAILURE:${key}:${current.incidentId}`,
    });
    current.alerted = !alertResult?.failed;
  }

  return {
    recordAdminLoginAttempt,
    recordForbiddenAccessAttempt,
    recordAuthorizedAccessSuccess,
    recordCriticalSystemFailure,
    recordCriticalSystemSuccess,
  };
}

const securityEventRecorder = createSecurityEventRecorder({
  notificationWriter: notificationEvents,
});

export const recordAdminLoginAttempt = securityEventRecorder.recordAdminLoginAttempt;
export const recordForbiddenAccessAttempt = securityEventRecorder.recordForbiddenAccessAttempt;
export const recordAuthorizedAccessSuccess = securityEventRecorder.recordAuthorizedAccessSuccess;
export const recordCriticalSystemFailure = securityEventRecorder.recordCriticalSystemFailure;
export const recordCriticalSystemSuccess = securityEventRecorder.recordCriticalSystemSuccess;
