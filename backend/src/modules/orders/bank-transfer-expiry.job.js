import prisma from '../../config/prisma.js';
import { notificationEvents } from '../notifications/notification-events.service.js';
import { restoreOrderResources } from './admin-order.service.js';
import { BANK_TRANSFER_WINDOW_MS } from './bank-transfer.js';

const POLL_INTERVAL_MS = 60 * 1000;
const EXPIRED_REASON = 'Quá hạn thanh toán chuyển khoản 30 phút.';

// Cancels one overdue order per transaction. Returns null when none is left or
// another run holds the lock.
async function cancelNextExpiredOrder({ cutoff, skippedIds, onSelected }) {
  return prisma.$transaction(async (tx) => {
    const [{ locked }] = await tx.$queryRaw`
      SELECT pg_try_advisory_xact_lock(724198, 2) AS locked
    `;
    if (!locked) return null;

    const [order] = await tx.$queryRaw`
      SELECT id, order_code AS "orderCode", customer_id AS "customerId"
      FROM orders
      WHERE payment_method = 'BANK_TRANSFER'
        AND payment_status = 'UNPAID'
        AND status = 'PENDING_CONFIRMATION'
        AND created_at <= ${cutoff}
        AND id <> ALL(${skippedIds}::uuid[])
      ORDER BY created_at ASC, id ASC
      LIMIT 1
      FOR UPDATE SKIP LOCKED
    `;
    if (!order) return null;
    onSelected(order.id);

    await restoreOrderResources(tx, order.id, 'ORDER_CANCELLED');
    await tx.order.update({ where: { id: order.id }, data: { status: 'CANCELLED' } });
    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        oldStatus: 'PENDING_CONFIRMATION',
        newStatus: 'CANCELLED',
        changedByAccountId: null,
        changedByNameSnapshot: 'System',
        reason: EXPIRED_REASON,
      },
    });
    return order;
  });
}

async function writeExpiryEvents(order) {
  await notificationEvents.writeAuditLog({
    actorAccountId: null,
    actorNameSnapshot: 'System',
    action: 'SYSTEM_BANK_TRANSFER_EXPIRED',
    entityType: 'ORDER',
    entityId: order.id,
    entityLabelSnapshot: order.orderCode,
    result: 'SUCCESS',
    reason: EXPIRED_REASON,
    oldData: { status: 'PENDING_CONFIRMATION' },
    newData: { status: 'CANCELLED' },
  });
  await notificationEvents.createCustomerNotification({
    accountId: order.customerId,
    type: 'ORDER_CANCELLED',
    title: 'Đơn hàng đã bị hủy',
    content: `Đơn hàng ${order.orderCode} đã bị hủy do chưa nhận được chuyển khoản trong 30 phút.`,
    relatedEntityType: 'ORDER',
    relatedEntityId: order.id,
    eventKey: `ORDER_CANCELLED:${order.id}`,
  });
}

export function createBankTransferExpiryJob({
  cancelNext = cancelNextExpiredOrder,
  writeEvents = writeExpiryEvents,
  logger = console,
  now = () => Date.now(),
  setIntervalFn = setInterval,
  clearIntervalFn = clearInterval,
} = {}) {
  let timer = null;
  let running = false;

  async function runNow() {
    if (running) return 0;
    running = true;
    const cutoff = new Date(now() - BANK_TRANSFER_WINDOW_MS);
    const skippedIds = [];
    let cancelledCount = 0;

    try {
      for (;;) {
        let selectedId = null;
        try {
          const order = await cancelNext({
            cutoff,
            skippedIds,
            onSelected: (id) => { selectedId = id; },
          });
          if (!order) return cancelledCount;
          cancelledCount += 1;
          await writeEvents(order);
        } catch (error) {
          logger.error('Expired bank transfer order could not be cancelled.', {
            orderId: selectedId,
            errorName: error?.name ?? 'Error',
            errorCode: typeof error?.code === 'string' ? error.code : 'UNKNOWN',
          });
          // Without a selected order the failure is not tied to one row: retry next time.
          if (!selectedId) return cancelledCount;
          skippedIds.push(selectedId);
        }
      }
    } finally {
      running = false;
    }
  }

  function start() {
    if (timer) return;
    void runNow();
    timer = setIntervalFn(() => { void runNow(); }, POLL_INTERVAL_MS);
    timer?.unref?.();
  }

  function stop() {
    if (timer) clearIntervalFn(timer);
    timer = null;
  }

  return { start, stop, runNow };
}

export const bankTransferExpiryJob = createBankTransferExpiryJob();
