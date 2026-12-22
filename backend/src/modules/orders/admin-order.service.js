import { Prisma } from '@prisma/client';
import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';

async function writePostCommitEvents(order, admin, reason) {
  try {
    await prisma.auditLog.create({
      data: {
        actorAccountId: admin.id,
        actorNameSnapshot: admin.fullName,
        action: 'ADMIN_ORDER_REJECTED',
        entityType: 'ORDER',
        entityId: order.id,
        entityLabelSnapshot: order.orderCode,
        result: 'SUCCESS',
        reason,
        oldData: { status: 'PENDING_CONFIRMATION' },
        newData: { status: 'REJECTED' },
      },
    });
  } catch (error) {
    console.error('Failed to write ADMIN_ORDER_REJECTED audit log.', error);
  }

  try {
    await prisma.notification.create({
      data: {
        recipientAccountId: order.customerId,
        recipientRole: 'CUSTOMER',
        type: 'ORDER_REJECTED',
        title: 'Đơn hàng bị từ chối',
        content: `Đơn hàng ${order.orderCode} đã bị từ chối. Lý do: ${reason}`,
        relatedEntityType: 'ORDER',
        relatedEntityId: order.id,
        eventKey: `ORDER_REJECTED:${order.id}`,
      },
    });
  } catch (error) {
    console.error('Failed to write ORDER_REJECTED notification.', error);
  }
}

export async function rejectAdminOrder(orderId, adminId, reason) {
  const result = await prisma.$transaction(async (tx) => {
    const lockedOrders = await tx.$queryRaw`
      SELECT
        o.id,
        o.order_code AS "orderCode",
        o.customer_id AS "customerId",
        o.status::text AS status
      FROM orders o
      WHERE o.id = ${orderId}::uuid
      FOR UPDATE
    `;

    const order = lockedOrders[0];
    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.');
    }

    if (order.status !== 'PENDING_CONFIRMATION') {
      throw new AppError(
        409,
        'ORDER_STATUS_INVALID',
        'Only orders awaiting confirmation can be rejected.'
      );
    }

    const admin = await tx.account.findFirst({
      where: { id: adminId, role: 'ADMIN', status: 'ACTIVE' },
      select: { id: true, fullName: true },
    });
    if (!admin) {
      throw new AppError(403, 'ADMIN_ACCOUNT_INVALID', 'Active Admin account is required.');
    }

    const orderItems = await tx.orderItem.findMany({
      where: { orderId },
      select: { variantId: true, quantity: true },
      orderBy: [{ variantId: 'asc' }, { id: 'asc' }],
    });

    if (orderItems.length === 0) {
      throw new AppError(409, 'ORDER_ITEMS_MISSING', 'Order has no items to restore.');
    }

    const quantitiesByVariant = new Map();
    for (const item of orderItems) {
      quantitiesByVariant.set(
        item.variantId,
        (quantitiesByVariant.get(item.variantId) ?? 0) + item.quantity
      );
    }

    for (const [variantId, quantity] of [...quantitiesByVariant.entries()].sort(([a], [b]) => a.localeCompare(b))) {
      const lockedVariants = await tx.$queryRaw`
        SELECT id, stock_quantity AS "stockQuantity"
        FROM product_variants
        WHERE id = ${variantId}::uuid
        FOR UPDATE
      `;
      const variant = lockedVariants[0];
      if (!variant) {
        throw new AppError(409, 'ORDER_VARIANT_MISSING', 'An order variant no longer exists.');
      }

      const quantityBefore = variant.stockQuantity;
      const quantityAfter = quantityBefore + quantity;
      await tx.productVariant.update({
        where: { id: variantId },
        data: { stockQuantity: quantityAfter },
      });
      await tx.inventoryAdjustment.create({
        data: {
          variantId,
          orderId,
          sourceType: 'ORDER_REJECTED',
          quantityBefore,
          quantityAfter,
        },
      });
    }

    const currentOrder = await tx.order.findUnique({
      where: { id: orderId },
      select: { couponId: true },
    });
    if (currentOrder?.couponId) {
      const couponUpdate = await tx.coupon.updateMany({
        where: {
          id: currentOrder.couponId,
          usedCount: { gt: 0 },
        },
        data: { usedCount: { decrement: 1 } },
      });
      if (couponUpdate.count !== 1) {
        throw new AppError(
          409,
          'COUPON_USAGE_INCONSISTENT',
          'Coupon usage could not be restored safely.'
        );
      }
    }

    await tx.order.update({
      where: { id: orderId },
      data: { status: 'REJECTED' },
    });
    await tx.orderStatusHistory.create({
      data: {
        orderId,
        oldStatus: 'PENDING_CONFIRMATION',
        newStatus: 'REJECTED',
        changedByAccountId: admin.id,
        changedByNameSnapshot: admin.fullName,
        reason,
      },
    });

    const updatedOrder = await tx.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        orderCode: true,
        customerId: true,
        status: true,
        paymentStatus: true,
        totalAmount: true,
        updatedAt: true,
      },
    });

    return { order: updatedOrder, admin };
  }, {
    isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
  });

  await writePostCommitEvents(result.order, result.admin, reason);
  return result.order;
}
