import { Prisma } from '@prisma/client';
import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';
import { notificationEvents } from '../notifications/notification-events.service.js';

const ORDER_SELECT = {
  id: true,
  orderCode: true,
  customerId: true,
  status: true,
  paymentStatus: true,
  totalAmount: true,
  updatedAt: true,
};

async function lockOrder(tx, orderId) {
  const rows = await tx.$queryRaw`
    SELECT id, order_code AS "orderCode", customer_id AS "customerId",
           status::text AS status, payment_status::text AS "paymentStatus",
           total_amount AS "totalAmount"
    FROM orders WHERE id = ${orderId}::uuid FOR UPDATE
  `;
  if (!rows[0]) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.');
  return rows[0];
}

async function getActiveAdmin(tx, adminId) {
  const admin = await tx.account.findFirst({
    where: { id: adminId, role: 'ADMIN', status: 'ACTIVE' },
    select: { id: true, fullName: true },
  });
  if (!admin) throw new AppError(403, 'ADMIN_ACCOUNT_INVALID', 'Active Admin account is required.');
  return admin;
}

async function writePostCommitEvents(order, admin, { action, oldStatus, newStatus, reason, notificationType, title, content }) {
  await notificationEvents.writeAuditLog({
    actorAccountId: admin.id,
    actorNameSnapshot: admin.fullName,
    action,
    entityType: 'ORDER',
    entityId: order.id,
    entityLabelSnapshot: order.orderCode,
    result: 'SUCCESS',
    reason: reason ?? null,
    oldData: { status: oldStatus },
    newData: { status: newStatus },
  });

  if (!notificationType) return;
  await notificationEvents.createCustomerNotification({
    accountId: order.customerId,
    type: notificationType,
    title,
    content: content ?? `Đơn hàng ${order.orderCode} đã chuyển sang trạng thái ${newStatus}.`,
    relatedEntityType: 'ORDER',
    relatedEntityId: order.id,
    eventKey: `${notificationType}:${order.id}`,
  });
}

async function restoreOrderResources(tx, orderId, sourceType) {
  const items = await tx.orderItem.findMany({
    where: { orderId },
    select: { variantId: true, quantity: true },
    orderBy: [{ variantId: 'asc' }, { id: 'asc' }],
  });
  if (!items.length) throw new AppError(409, 'ORDER_ITEMS_MISSING', 'Order has no items to restore.');

  const quantities = new Map();
  for (const item of items) quantities.set(item.variantId, (quantities.get(item.variantId) ?? 0) + item.quantity);

  for (const [variantId, quantity] of [...quantities.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const rows = await tx.$queryRaw`
      SELECT id, stock_quantity AS "stockQuantity"
      FROM product_variants WHERE id = ${variantId}::uuid FOR UPDATE
    `;
    const variant = rows[0];
    if (!variant) throw new AppError(409, 'ORDER_VARIANT_MISSING', 'An order variant no longer exists.');
    const quantityAfter = variant.stockQuantity + quantity;
    if (!Number.isSafeInteger(quantityAfter) || quantityAfter > 2147483647) {
      throw new AppError(409, 'INVENTORY_OVERFLOW', 'Restoring this order would exceed the supported stock quantity.');
    }
    await tx.productVariant.update({ where: { id: variantId }, data: { stockQuantity: quantityAfter } });
    await tx.inventoryAdjustment.create({
      data: { variantId, orderId, sourceType, quantityBefore: variant.stockQuantity, quantityAfter },
    });
  }

  const order = await tx.order.findUnique({ where: { id: orderId }, select: { couponId: true } });
  if (order?.couponId) {
    const updated = await tx.coupon.updateMany({
      where: { id: order.couponId, usedCount: { gt: 0 } },
      data: { usedCount: { decrement: 1 } },
    });
    if (updated.count !== 1) {
      throw new AppError(409, 'COUPON_USAGE_INCONSISTENT', 'Coupon usage could not be restored safely.');
    }
  }
}

async function changeStatus({ orderId, adminId, expectedStatus, nextStatus, reason, action, notificationType, title, content, restoreSource }) {
  const result = await prisma.$transaction(async (tx) => {
    const order = await lockOrder(tx, orderId);
    if (order.status !== expectedStatus) {
      throw new AppError(409, 'ORDER_STATUS_INVALID', `Only ${expectedStatus} orders can be changed to ${nextStatus}.`);
    }
    const admin = await getActiveAdmin(tx, adminId);
    if (restoreSource) await restoreOrderResources(tx, orderId, restoreSource);

    await tx.order.update({ where: { id: orderId }, data: { status: nextStatus } });
    await tx.orderStatusHistory.create({
      data: {
        orderId, oldStatus: expectedStatus, newStatus: nextStatus,
        changedByAccountId: admin.id, changedByNameSnapshot: admin.fullName, reason: reason ?? null,
      },
    });
    const updatedOrder = await tx.order.findUnique({ where: { id: orderId }, select: ORDER_SELECT });
    return { order: updatedOrder, admin };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });

  await writePostCommitEvents(result.order, result.admin, {
    action, oldStatus: expectedStatus, newStatus: nextStatus, reason,
    notificationType, title,
    content: content ?? `Đơn hàng ${result.order.orderCode} đã chuyển sang trạng thái ${nextStatus}.`,
  });
  return result.order;
}

export async function rejectAdminOrder(orderId, adminId, reason) {
  return changeStatus({
    orderId, adminId, expectedStatus: 'PENDING_CONFIRMATION', nextStatus: 'REJECTED', reason,
    action: 'ADMIN_ORDER_REJECTED', notificationType: 'ORDER_REJECTED', title: 'Đơn hàng bị từ chối',
    content: null, restoreSource: 'ORDER_REJECTED',
  });
}

export async function confirmAdminOrder(orderId, adminId) {
  return changeStatus({
    orderId, adminId, expectedStatus: 'PENDING_CONFIRMATION', nextStatus: 'CONFIRMED',
    action: 'ADMIN_ORDER_CONFIRMED', notificationType: 'ORDER_CONFIRMED', title: 'Đơn hàng đã được xác nhận',
  });
}

export async function shipAdminOrder(orderId, adminId) {
  return changeStatus({
    orderId, adminId, expectedStatus: 'CONFIRMED', nextStatus: 'SHIPPING',
    action: 'ADMIN_ORDER_SHIPPED', notificationType: 'ORDER_SHIPPED', title: 'Đơn hàng đang được giao',
  });
}

export async function cancelAdminOrder(orderId, adminId, reason) {
  const result = await prisma.$transaction(async (tx) => {
    const order = await lockOrder(tx, orderId);
    if (order.status !== 'SHIPPING') throw new AppError(409, 'ORDER_STATUS_INVALID', 'Only shipping orders can be cancelled.');
    const failures = await tx.deliveryFailure.count({ where: { orderId } });
    if (failures !== 3) throw new AppError(409, 'DELIVERY_FAILURE_COUNT_INVALID', 'Order must have exactly three delivery failures.');
    const admin = await getActiveAdmin(tx, adminId);
    await restoreOrderResources(tx, orderId, 'DELIVERY_FAILURE_CANCELLED');
    await tx.order.update({ where: { id: orderId }, data: { status: 'CANCELLED' } });
    await tx.orderStatusHistory.create({
      data: { orderId, oldStatus: 'SHIPPING', newStatus: 'CANCELLED', changedByAccountId: admin.id, changedByNameSnapshot: admin.fullName, reason },
    });
    return { order: await tx.order.findUnique({ where: { id: orderId }, select: ORDER_SELECT }), admin };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });

  await writePostCommitEvents(result.order, result.admin, {
    action: 'ADMIN_ORDER_CANCELLED_AFTER_DELIVERY_FAILURE',
    oldStatus: 'SHIPPING', newStatus: 'CANCELLED', reason,
    notificationType: 'ORDER_CANCELLED', title: 'Đơn hàng đã bị hủy',
    content: `Đơn hàng ${result.order.orderCode} đã bị hủy do giao hàng thất bại ba lần. Lý do: ${reason}`,
  });
  return result.order;
}

export async function recordAdminDeliveryFailure(orderId, adminId, reason) {
  return prisma.$transaction(async (tx) => {
    const order = await lockOrder(tx, orderId);
    if (order.status !== 'SHIPPING') throw new AppError(409, 'ORDER_STATUS_INVALID', 'Delivery failures can only be recorded for shipping orders.');
    const admin = await getActiveAdmin(tx, adminId);
    const count = await tx.deliveryFailure.count({ where: { orderId } });
    if (count >= 3) throw new AppError(409, 'DELIVERY_FAILURE_LIMIT_REACHED', 'The order already has three delivery failures.');
    const failure = await tx.deliveryFailure.create({
      data: { orderId, adminId: admin.id, reason, attemptedAt: new Date() },
      select: { id: true, orderId: true, adminId: true, reason: true, attemptedAt: true },
    });
    return { failure, failureCount: count + 1 };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
}

function utcDate(value) {
  const date = new Date(value);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

async function incrementStatistic(tx, { date, metricType, dimensionType, dimensionKey, label, amount }) {
  await tx.businessStatistic.upsert({
    where: { statisticDate_metricType_dimensionType_dimensionKey: { statisticDate: date, metricType, dimensionType, dimensionKey } },
    create: { statisticDate: date, metricType, dimensionType, dimensionKey, dimensionLabelSnapshot: label, metricValue: amount },
    update: { metricValue: { increment: amount } },
  });
}

export async function deliverAdminOrder(orderId, adminId) {
  const result = await prisma.$transaction(async (tx) => {
    const order = await lockOrder(tx, orderId);
    if (order.status !== 'SHIPPING') throw new AppError(409, 'ORDER_STATUS_INVALID', 'Only shipping orders can be delivered.');
    const admin = await getActiveAdmin(tx, adminId);
    const items = await tx.orderItem.findMany({
      where: { orderId },
      select: { productId: true, productNameSnapshot: true, quantity: true },
      orderBy: [{ productId: 'asc' }, { id: 'asc' }],
    });
    if (!items.length) throw new AppError(409, 'ORDER_ITEMS_MISSING', 'Order has no items.');

    const deliveredAt = new Date();
    const statisticDate = utcDate(deliveredAt);
    await incrementStatistic(tx, {
      date: statisticDate, metricType: 'DAILY_REVENUE', dimensionType: 'ALL',
      dimensionKey: 'ALL', label: 'Tất cả sản phẩm', amount: BigInt(order.totalAmount),
    });
    const byProduct = new Map();
    for (const item of items) byProduct.set(item.productId, (byProduct.get(item.productId) ?? 0) + item.quantity);
    for (const [productId, quantity] of byProduct) {
      const label = items.find((item) => item.productId === productId)?.productNameSnapshot ?? productId;
      await incrementStatistic(tx, {
        date: statisticDate, metricType: 'DAILY_PRODUCT_SALES', dimensionType: 'PRODUCT',
        dimensionKey: productId, label, amount: BigInt(quantity),
      });
    }

    await tx.order.update({ where: { id: orderId }, data: { status: 'DELIVERED' } });
    await tx.orderStatusHistory.create({
      data: { orderId, oldStatus: 'SHIPPING', newStatus: 'DELIVERED', changedByAccountId: admin.id, changedByNameSnapshot: admin.fullName },
    });
    return { order: await tx.order.findUnique({ where: { id: orderId }, select: ORDER_SELECT }), admin };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });

  await writePostCommitEvents(result.order, result.admin, {
    action: 'ADMIN_ORDER_DELIVERED', oldStatus: 'SHIPPING', newStatus: 'DELIVERED',
    notificationType: 'ORDER_DELIVERED', title: 'Đơn hàng đã được giao thành công',
  });
  return result.order;
}

export async function confirmAdminCODPayment(orderId, adminId) {
  const result = await prisma.$transaction(async (tx) => {
    const order = await lockOrder(tx, orderId);
    if (order.status !== 'DELIVERED' || order.paymentStatus !== 'UNPAID') {
      throw new AppError(409, 'COD_PAYMENT_NOT_ELIGIBLE', 'Only delivered unpaid orders can be confirmed as paid.');
    }
    const admin = await getActiveAdmin(tx, adminId);
    const paidAt = new Date();
    const payment = await tx.cODPayment.create({
      data: { orderId, amount: BigInt(order.totalAmount), confirmedByAdminId: admin.id, paidAt },
      select: { id: true, orderId: true, amount: true, confirmedByAdminId: true, paidAt: true },
    });
    await tx.order.update({ where: { id: orderId }, data: { paymentStatus: 'PAID' } });
    return { payment, order: await tx.order.findUnique({ where: { id: orderId }, select: ORDER_SELECT }), admin };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });

  await writePostCommitEvents(result.order, result.admin, {
    action: 'ADMIN_COD_PAYMENT_CONFIRMED', oldStatus: 'DELIVERED', newStatus: 'DELIVERED',
    notificationType: 'ORDER_PAYMENT_CONFIRMED', title: 'Đã xác nhận thu tiền COD',
    content: `Đơn hàng ${result.order.orderCode} đã được xác nhận thanh toán COD.`,
  });
  return { ...result.payment, amount: result.payment.amount.toString() };
}



export async function confirmAdminBankTransferPayment(orderId, adminId, body) {
  const result = await prisma.$transaction(async (tx) => {
    const order = await lockOrder(tx, orderId);
    const details = await tx.order.findUnique({
      where: { id: orderId },
      select: { paymentMethod: true },
    });
    if (details.paymentMethod !== 'BANK_TRANSFER' || order.paymentStatus !== 'UNPAID') {
      throw new AppError(409, 'BANK_TRANSFER_NOT_ELIGIBLE', 'Only unpaid bank transfer orders can be confirmed.');
    }
    if (BigInt(body.confirmedAmount) !== BigInt(order.totalAmount)) {
      throw new AppError(422, 'BANK_TRANSFER_AMOUNT_MISMATCH', 'Confirmed amount must exactly match the order total.');
    }
    const admin = await getActiveAdmin(tx, adminId);
    const confirmedAt = new Date();
    const payment = await tx.bankTransferPayment.upsert({
      where: { orderId },
      create: {
        orderId, confirmedAt, confirmedByAdminId: admin.id,
        confirmedAmount: BigInt(body.confirmedAmount),
        transferReference: body.transferReference?.trim() || null,
      },
      update: {
        confirmedAt, confirmedByAdminId: admin.id,
        confirmedAmount: BigInt(body.confirmedAmount),
        transferReference: body.transferReference?.trim() || null,
      },
      select: { id: true, orderId: true, confirmedAt: true, confirmedByAdminId: true, confirmedAmount: true, transferReference: true },
    });
    await tx.order.update({ where: { id: orderId }, data: { paymentStatus: 'PAID' } });
    return { payment, order: await tx.order.findUnique({ where: { id: orderId }, select: ORDER_SELECT }), admin };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });

  await writePostCommitEvents(result.order, result.admin, {
    action: 'ADMIN_BANK_TRANSFER_CONFIRMED', oldStatus: 'UNPAID', newStatus: 'PAID',
    reason: result.payment.transferReference ? `Bank transfer reference: ${result.payment.transferReference}` : null,
    notificationType: 'ORDER_PAYMENT_CONFIRMED', title: 'Đã xác nhận thanh toán chuyển khoản',
    content: `Đơn hàng ${result.order.orderCode} đã được Admin xác nhận đã nhận đủ tiền chuyển khoản.`,
  });
  return { ...result.payment, confirmedAmount: result.payment.confirmedAmount.toString() };
}

function serializeAdminOrderMoney(order) {
  return {
    ...order,
    subtotal: order.subtotal.toString(),
    discountAmount: order.discountAmount.toString(),
    shippingFee: order.shippingFee.toString(),
    totalAmount: order.totalAmount.toString(),
    ...(order.orderItems ? {
      orderItems: order.orderItems.map((item) => ({
        ...item,
        lineTotal: item.lineTotal.toString(),
      })),
    } : {}),
    ...(order.codPayment ? {
      codPayment: { ...order.codPayment, amount: order.codPayment.amount.toString() },
    } : {}),
    ...(order.bankTransferPayment ? {
      bankTransferPayment: { ...order.bankTransferPayment, confirmedAmount: order.bankTransferPayment.confirmedAmount?.toString() ?? null },
    } : {}),
  };
}

export async function listAdminOrders(filters) {
  const where = {
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.paymentStatus ? { paymentStatus: filters.paymentStatus } : {}),
    ...(filters.dateFrom || filters.dateTo ? {
      createdAt: {
        ...(filters.dateFrom ? { gte: new Date(filters.dateFrom) } : {}),
        ...(filters.dateTo ? { lte: new Date(filters.dateTo) } : {}),
      },
    } : {}),
    ...(filters.keyword ? {
      OR: [
        { orderCode: { contains: filters.keyword, mode: 'insensitive' } },
        { customer: { fullName: { contains: filters.keyword, mode: 'insensitive' } } },
        { customer: { email: { contains: filters.keyword, mode: 'insensitive' } } },
        { customer: { phone: { contains: filters.keyword, mode: 'insensitive' } } },
      ],
    } : {}),
  };
  const skip = (filters.page - 1) * filters.limit;
  const orderBy = { [filters.sortBy]: filters.sortOrder };
  const [rows, totalItems] = await prisma.$transaction([
    prisma.order.findMany({
      where, orderBy, skip, take: filters.limit,
      select: {
        id: true, orderCode: true, customerId: true, status: true,
        paymentStatus: true, totalAmount: true, createdAt: true,
        customer: { select: { fullName: true, email: true, phone: true } },
      },
    }),
    prisma.order.count({ where }),
  ]);
  return {
    items: rows.map((order) => ({
      id: order.id,
      orderCode: order.orderCode,
      customer: { id: order.customerId, ...order.customer },
      status: order.status,
      paymentStatus: order.paymentStatus,
      totalAmount: order.totalAmount.toString(),
      createdAt: order.createdAt,
    })),
    pagination: {
      page: filters.page,
      limit: filters.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / filters.limit),
    },
  };
}

export async function getAdminOrder(orderId) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true, orderCode: true, customerId: true, status: true,
      paymentMethod: true, paymentStatus: true, subtotal: true,
      discountAmount: true, shippingFee: true, totalAmount: true,
      couponId: true, couponCodeSnapshot: true,
      recipientNameSnapshot: true, recipientPhoneSnapshot: true,
      provinceSnapshot: true, wardSnapshot: true, detailAddressSnapshot: true,
      createdAt: true, updatedAt: true,
      customer: { select: { id: true, fullName: true, email: true, phone: true } },
      orderItems: {
        select: {
          id: true, productCodeSnapshot: true, productNameSnapshot: true,
          shirtTypeSnapshot: true, sizeSnapshot: true, unitPrice: true,
          quantity: true, lineTotal: true,
        },
        orderBy: { id: 'asc' },
      },
      codPayment: {
        select: { id: true, amount: true, paidAt: true },
      },
      bankTransferPayment: {
        select: { id: true, reportedAt: true, confirmedAt: true, confirmedByAdminId: true, confirmedAmount: true, transferReference: true },
      },
      statusHistories: {
        select: {
          id: true, oldStatus: true, newStatus: true,
          changedByNameSnapshot: true, reason: true, createdAt: true,
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      },
      deliveryFailures: {
        select: { id: true, reason: true, attemptedAt: true },
        orderBy: [{ attemptedAt: 'asc' }, { id: 'asc' }],
      },
    },
  });
  if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.');
  return serializeAdminOrderMoney(order);
}
