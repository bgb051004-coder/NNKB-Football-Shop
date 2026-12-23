import prisma from '../../config/prisma.js';
import { notificationEvents } from './notification-events.service.js';

const OVERDUE_CONFIRMATION_MS = 24 * 60 * 60 * 1000;
const DEFAULT_POLL_INTERVAL_MS = 15 * 60 * 1000;
const BATCH_SIZE = 500;

export function createAdminNotificationJobs({
  orderRepository,
  notificationWriter,
  logger = console,
  now = () => new Date(),
  setIntervalFn = setInterval,
  clearIntervalFn = clearInterval,
  pollIntervalMs = DEFAULT_POLL_INTERVAL_MS,
} = {}) {
  if (!orderRepository?.findMany || !notificationWriter?.createAdminNotification) {
    throw new TypeError('Admin notification jobs require order and notification services.');
  }

  async function notifyOverduePendingOrders() {
    const cutoff = new Date(now().getTime() - OVERDUE_CONFIRMATION_MS);
    const orders = await orderRepository.findMany({
      where: {
        status: 'PENDING_CONFIRMATION',
        createdAt: { lte: cutoff },
      },
      select: { id: true, orderCode: true, createdAt: true },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: BATCH_SIZE,
    });

    for (const order of orders) {
      await notificationWriter.createAdminNotification({
        type: 'ORDER',
        title: 'Đơn hàng quá hạn xác nhận',
        content: `Đơn hàng ${order.orderCode} đã chờ xác nhận quá 24 giờ.`,
        relatedEntityType: 'ORDER',
        relatedEntityId: order.id,
        eventKey: `ORDER_PENDING_OVERDUE:${order.id}`,
      });
    }

    return orders.length;
  }

  let timer = null;
  let stopped = false;

  async function runSafely() {
    try {
      return await notifyOverduePendingOrders();
    } catch (error) {
      logger.error('Admin overdue-order notification scan failed.', {
        errorName: error?.name ?? 'Error',
        errorCode: typeof error?.code === 'string' ? error.code : 'UNKNOWN',
      });
      return 0;
    }
  }

  function start() {
    if (timer || stopped) return;
    void runSafely();
    timer = setIntervalFn(() => {
      void runSafely();
    }, pollIntervalMs);
    timer?.unref?.();
  }

  function stop() {
    stopped = true;
    if (timer) clearIntervalFn(timer);
    timer = null;
  }

  return { start, stop, runNow: runSafely };
}

const adminNotificationJobs = createAdminNotificationJobs({
  orderRepository: prisma.order,
  notificationWriter: notificationEvents,
});

export const startAdminNotificationJobs = adminNotificationJobs.start;
export const stopAdminNotificationJobs = adminNotificationJobs.stop;
