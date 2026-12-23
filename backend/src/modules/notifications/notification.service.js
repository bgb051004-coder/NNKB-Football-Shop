import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';

function paginationFor(query, totalItems) {
  return {
    page: query.page,
    limit: query.limit,
    totalItems,
    totalPages: Math.ceil(totalItems / query.limit),
  };
}

const CUSTOMER_NOTIFICATION_CATEGORIES = {
  ORDER: [
    'ORDER_CREATED',
    'ORDER_CONFIRMED',
    'ORDER_REJECTED',
    'ORDER_CANCELLED',
    'ORDER_SHIPPED',
    'ORDER_DELIVERED',
    'ORDER_PAYMENT_CONFIRMED',
  ],
  ACCOUNT: ['ACCOUNT_LOCKED', 'ACCOUNT_UNLOCKED'],
};

function recipientWhere(accountId, role) {
  return { recipientAccountId: accountId, recipientRole: role };
}

export async function listNotifications(accountId, role, query) {
  const categoryTypes = role === 'CUSTOMER'
    ? CUSTOMER_NOTIFICATION_CATEGORIES[query.type]
    : null;
  const where = {
    ...recipientWhere(accountId, role),
    ...(categoryTypes
      ? { type: { in: categoryTypes } }
      : query.type
        ? { type: query.type }
        : {}),
    ...(query.isRead === undefined ? {} : { isRead: query.isRead }),
  };
  const [totalItems, items, unreadCount] = await Promise.all([
    prisma.notification.count({ where }),
    prisma.notification.findMany({
      where,
      select: {
        id: true,
        type: true,
        title: true,
        content: true,
        isRead: true,
        relatedEntityType: true,
        relatedEntityId: true,
        createdAt: true,
        readAt: true,
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.notification.count({
      where: { ...recipientWhere(accountId, role), isRead: false },
    }),
  ]);

  return { items, unreadCount, pagination: paginationFor(query, totalItems) };
}

export async function getNotificationDetail(accountId, role, notificationId) {
  const where = { id: notificationId, ...recipientWhere(accountId, role) };
  const existing = await prisma.notification.findFirst({ where });
  if (!existing) {
    throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notification was not found.');
  }

  if (!existing.isRead) {
    await prisma.notification.updateMany({
      where: { ...where, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
  }

  return prisma.notification.findFirst({
    where,
    select: {
      id: true,
      type: true,
      title: true,
      content: true,
      isRead: true,
      relatedEntityType: true,
      relatedEntityId: true,
      createdAt: true,
      readAt: true,
    },
  });
}

export async function markNotificationRead(accountId, role, notificationId) {
  const where = { id: notificationId, ...recipientWhere(accountId, role) };
  const result = await prisma.notification.updateMany({
    where: { ...where, isRead: false },
    data: { isRead: true, readAt: new Date() },
  });
  if (result.count === 0) {
    const exists = await prisma.notification.findFirst({ where, select: { id: true } });
    if (!exists) {
      throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notification was not found.');
    }
  }
  return { id: notificationId, isRead: true };
}

export async function markAllNotificationsRead(accountId, role) {
  const result = await prisma.notification.updateMany({
    where: { ...recipientWhere(accountId, role), isRead: false },
    data: { isRead: true, readAt: new Date() },
  });
  return { updatedCount: result.count };
}

export async function deleteNotification(accountId, role, notificationId) {
  const result = await prisma.notification.deleteMany({
    where: { id: notificationId, ...recipientWhere(accountId, role) },
  });
  if (result.count === 0) {
    throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notification was not found.');
  }
}

export async function bulkDeleteNotifications(accountId, role, notificationIds) {
  const result = await prisma.notification.deleteMany({
    where: {
      ...recipientWhere(accountId, role),
      id: { in: notificationIds },
    },
  });
  return {
    deletedCount: result.count,
    notDeletedCount: notificationIds.length - result.count,
  };
}
