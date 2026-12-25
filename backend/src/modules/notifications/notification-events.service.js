import prisma from '../../config/prisma.js';
import { publishNotificationCreated } from './notification-bus.js';

const MAX_NOTIFICATION_ATTEMPTS = 3;
const RETRY_DELAYS_MS = [100, 300];

function isDuplicateEvent(error) {
  return error?.code === 'P2002';
}

function safeErrorMetadata(error) {
  return {
    errorName: typeof error?.name === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(error.name)
      ? error.name
      : 'Error',
    errorCode: typeof error?.code === 'string' && /^[A-Z0-9_]{1,80}$/.test(error.code)
      ? error.code
      : 'UNKNOWN',
  };
}

export function createNotificationEventWriter({
  database,
  logger = console,
  sleep = (milliseconds) => new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  }),
  onCreated = () => {},
} = {}) {
  if (!database?.notification || !database?.account) {
    throw new TypeError('Notification event writer requires notification and account models.');
  }

  // A failing listener must not make the saved notification look unsaved.
  function announceCreated(notification) {
    try {
      onCreated(notification);
    } catch (error) {
      logger.error('Notification listener failed.', {
        type: notification.type,
        ...safeErrorMetadata(error),
      });
    }
  }

  async function writeNotification(data) {
    for (let attempt = 1; attempt <= MAX_NOTIFICATION_ATTEMPTS; attempt += 1) {
      try {
        const notification = await database.notification.create({ data });
        announceCreated(notification);
        return { created: true, duplicate: false, notification };
      } catch (error) {
        if (isDuplicateEvent(error)) {
          return { created: false, duplicate: true, notification: null };
        }

        if (attempt === MAX_NOTIFICATION_ATTEMPTS) {
          logger.error('Notification event could not be persisted after retries.', {
            type: data.type,
            attempt,
            ...safeErrorMetadata(error),
          });
          return { created: false, duplicate: false, notification: null };
        }

        await sleep(RETRY_DELAYS_MS[attempt - 1]);
      }
    }

    return { created: false, duplicate: false, notification: null };
  }


  async function writeAuditLog(data) {
    if (!database.auditLog?.create) {
      logger.error('AuditLog writer is not available.', {
        action: data.action,
        entityType: data.entityType,
      });
      return { created: false, failed: true };
    }

    for (let attempt = 1; attempt <= MAX_NOTIFICATION_ATTEMPTS; attempt += 1) {
      try {
        const auditLog = await database.auditLog.create({ data });
        return { created: true, failed: false, auditLog };
      } catch (error) {
        if (attempt === MAX_NOTIFICATION_ATTEMPTS) {
          logger.error('AuditLog event could not be persisted after retries.', {
            action: data.action,
            entityType: data.entityType,
            attempt,
            ...safeErrorMetadata(error),
          });
          return { created: false, failed: true };
        }
        await sleep(RETRY_DELAYS_MS[attempt - 1]);
      }
    }

    return { created: false, failed: true };
  }

  async function createCustomerNotification({
    accountId,
    type,
    title,
    content,
    relatedEntityType = null,
    relatedEntityId = null,
    eventKey,
  }) {
    return writeNotification({
      recipientAccountId: accountId,
      recipientRole: 'CUSTOMER',
      type,
      title,
      content,
      relatedEntityType,
      relatedEntityId,
      eventKey,
    });
  }

  async function createAdminNotification({
    type,
    title,
    content,
    relatedEntityType = null,
    relatedEntityId = null,
    eventKey,
  }) {
    let admins;
    for (let attempt = 1; attempt <= MAX_NOTIFICATION_ATTEMPTS; attempt += 1) {
      try {
        admins = await database.account.findMany({
          where: { role: 'ADMIN', status: 'ACTIVE' },
          select: { id: true },
        });
        break;
      } catch (error) {
        if (attempt === MAX_NOTIFICATION_ATTEMPTS) {
          logger.error('Active Admin recipients could not be loaded after retries.', {
            type,
            attempt,
            ...safeErrorMetadata(error),
          });
          return { createdCount: 0, failed: true };
        }
        await sleep(RETRY_DELAYS_MS[attempt - 1]);
      }
    }

    const results = await Promise.all(admins.map((admin) => writeNotification({
      recipientAccountId: admin.id,
      recipientRole: 'ADMIN',
      type,
      title,
      content,
      relatedEntityType,
      relatedEntityId,
      eventKey,
    })));

    return {
      createdCount: results.filter((result) => result.created).length,
      duplicateCount: results.filter((result) => result.duplicate).length,
      failed: results.some((result) => !result.created && !result.duplicate),
    };
  }

  async function notifyInventoryThresholdCrossing({
    adjustmentId,
    variantId,
    productCode,
    productName,
    size,
    quantityBefore,
    quantityAfter,
    threshold,
  }) {
    const isOutOfStock = quantityBefore > 0 && quantityAfter === 0;
    const isLowStock = !isOutOfStock
      && quantityBefore > threshold
      && quantityAfter > 0
      && quantityAfter <= threshold;

    if (!isOutOfStock && !isLowStock) {
      return { createdCount: 0, duplicateCount: 0, failed: false, skipped: true };
    }

    return createAdminNotification({
      type: 'INVENTORY',
      title: isOutOfStock ? 'Biến thể sản phẩm đã hết hàng' : 'Tồn kho sản phẩm xuống thấp',
      content: isOutOfStock
        ? `Sản phẩm ${productCode} – ${productName}, size ${size} đã hết hàng.`
        : `Sản phẩm ${productCode} – ${productName}, size ${size} còn ${quantityAfter} sản phẩm (ngưỡng cảnh báo: ${threshold}).`,
      relatedEntityType: 'PRODUCT_VARIANT',
      relatedEntityId: variantId,
      eventKey: `INVENTORY_THRESHOLD:${adjustmentId}`,
    });
  }

  return { createCustomerNotification, createAdminNotification, writeAuditLog, notifyInventoryThresholdCrossing };
}

export const notificationEvents = createNotificationEventWriter({
  database: prisma,
  onCreated: publishNotificationCreated,
});
