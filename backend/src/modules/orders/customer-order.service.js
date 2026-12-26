import { createHash } from 'node:crypto';
import { Prisma } from '@prisma/client';
import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';
import { notificationEvents } from '../notifications/notification-events.service.js';

const SHIPPING_FEE_KEY = 'shipping_fee';

function normalizeRequest(body) {
  return {
    addressId: body.addressId,
    items: [...body.items]
      .map((item) => ({
        variantId: item.variantId,
        quantity: item.quantity,
        expectedUnitPrice: item.expectedUnitPrice,
        cartItemId: item.cartItemId ?? null,
        cartItemUpdatedAt: item.cartItemUpdatedAt
          ? new Date(item.cartItemUpdatedAt).toISOString()
          : null,
      }))
      .sort((a, b) => a.variantId.localeCompare(b.variantId)),
    coupon: body.coupon?.code ? { code: body.coupon.code.trim().toUpperCase() } : null,
    expectedShippingFee: body.expectedShippingFee,
    paymentMethod: body.paymentMethod ?? 'COD',
  };
}

function hashRequest(request) {
  return createHash('sha256').update(JSON.stringify(request)).digest('hex');
}

function calculateDiscount(coupon, subtotal) {
  if (!coupon) return 0n;
  if (subtotal < coupon.minOrderAmount) {
    throw new AppError(422, 'COUPON_MINIMUM_NOT_MET', 'Order subtotal does not meet the coupon minimum.');
  }
  let discount;
  if (coupon.discountType === 'PERCENTAGE') {
    discount = (subtotal * coupon.discountValue) / 100n;
  } else {
    discount = coupon.discountValue;
  }
  if (coupon.maxDiscountAmount !== null && discount > coupon.maxDiscountAmount) {
    discount = coupon.maxDiscountAmount;
  }
  return discount > subtotal ? subtotal : discount;
}

function serializeOrder(order) {
  return {
    id: order.id,
    orderCode: order.orderCode,
    status: order.status,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    subtotal: order.subtotal.toString(),
    discountAmount: order.discountAmount.toString(),
    shippingFee: order.shippingFee.toString(),
    totalAmount: order.totalAmount.toString(),
    createdAt: order.createdAt,
  };
}

async function findExistingOrder(customerId, key, requestHash, tx = prisma) {
  const existing = await tx.order.findUnique({
    where: { customerId_idempotencyKey: { customerId, idempotencyKey: key } },
  });
  if (!existing) return null;
  if (existing.requestHash !== requestHash) {
    throw new AppError(409, 'IDEMPOTENCY_KEY_REUSED', 'Idempotency-Key was already used with a different request.');
  }
  return { replayed: true, order: serializeOrder(existing) };
}

async function writePostCommitEvents(order, customer) {
  await notificationEvents.createCustomerNotification({
    accountId: customer.id,
    type: 'ORDER_CREATED',
    title: 'Đặt hàng thành công',
    content: `Đơn hàng ${order.orderCode} đã được tạo và đang chờ xác nhận.`,
    relatedEntityType: 'ORDER',
    relatedEntityId: order.id,
    eventKey: `ORDER_CREATED:${order.id}`,
  });

  await notificationEvents.createAdminNotification({
    type: 'ORDER',
    title: 'Có đơn hàng mới',
    content: `Đơn hàng ${order.orderCode} vừa được tạo và đang chờ xác nhận.`,
    relatedEntityType: 'ORDER',
    relatedEntityId: order.id,
    eventKey: `ORDER_CREATED:${order.id}`,
  });
}

export async function createCustomerOrder(customerId, idempotencyKey, body) {
  const normalized = normalizeRequest(body);
  if (normalized.paymentMethod === 'BANK_TRANSFER' && (process.env.BANK_TRANSFER_ENABLED !== 'true' || !process.env.BANK_TRANSFER_ACCOUNT_NUMBER || !process.env.BANK_TRANSFER_ACCOUNT_NAME)) {
    throw new AppError(422, 'BANK_TRANSFER_UNAVAILABLE', 'Bank transfer payment is not configured.');
  }
  const requestHash = hashRequest(normalized);
  const replay = await findExistingOrder(customerId, idempotencyKey, requestHash);
  if (replay) return replay;

  try {
    const created = await prisma.$transaction(async (tx) => {
      const duplicate = await findExistingOrder(customerId, idempotencyKey, requestHash, tx);
      if (duplicate) return duplicate;

      const address = await tx.address.findFirst({
        where: { id: normalized.addressId, customerId },
      });
      if (!address) {
        throw new AppError(404, 'ADDRESS_NOT_FOUND', 'Delivery address was not found.');
      }

      const shippingConfig = await tx.systemConfiguration.findUnique({
        where: { configKey: SHIPPING_FEE_KEY },
        select: { configValue: true },
      });
      const shippingFeeValue = shippingConfig?.configValue;
      if (!Number.isSafeInteger(shippingFeeValue) || shippingFeeValue < 0) {
        throw new AppError(503, 'SHIPPING_FEE_UNAVAILABLE', 'Shipping fee is not configured correctly.');
      }
      const shippingFee = BigInt(shippingFeeValue);
      if (shippingFee !== BigInt(normalized.expectedShippingFee)) {
        throw new AppError(422, 'SHIPPING_FEE_CHANGED', 'Shipping fee has changed. Please review your order.');
      }

      const variantIds = normalized.items.map((item) => item.variantId);
      const variants = await tx.$queryRaw`
        SELECT
          v.id,
          v.product_id AS "productId",
          v.size,
          v.stock_quantity AS "stockQuantity",
          v.status::text AS "variantStatus",
          p.product_code AS "productCode",
          p.name AS "productName",
          p.shirt_type AS "shirtType",
          p.price,
          p.status::text AS "productStatus"
        FROM product_variants v
        JOIN products p ON p.id = v.product_id
        WHERE v.id = ANY(${variantIds}::uuid[])
        ORDER BY v.id
        FOR UPDATE OF v
      `;
      const variantMap = new Map(variants.map((variant) => [variant.id, variant]));
      if (variantMap.size !== normalized.items.length) {
        throw new AppError(404, 'VARIANT_NOT_FOUND', 'One or more product variants were not found.');
      }

      let subtotal = 0n;
      const orderItems = [];
      for (const item of normalized.items) {
        const variant = variantMap.get(item.variantId);
        if (variant.productStatus !== 'ACTIVE' || variant.variantStatus !== 'ACTIVE') {
          throw new AppError(422, variant.variantStatus !== 'ACTIVE' ? 'VARIANT_INACTIVE' : 'PRODUCT_INACTIVE', 'A product or variant is no longer available.');
        }
        if (variant.price !== item.expectedUnitPrice) {
          throw new AppError(422, 'PRICE_CHANGED', 'A product price has changed. Please review your order.');
        }
        if (variant.stockQuantity < item.quantity) {
          throw new AppError(409, 'INSUFFICIENT_STOCK', 'A product variant does not have enough stock.');
        }
        const lineTotal = BigInt(variant.price) * BigInt(item.quantity);
        subtotal += lineTotal;
        orderItems.push({
          productId: variant.productId,
          variantId: variant.id,
          productCodeSnapshot: variant.productCode,
          productNameSnapshot: variant.productName,
          shirtTypeSnapshot: variant.shirtType,
          sizeSnapshot: variant.size,
          unitPrice: variant.price,
          quantity: item.quantity,
          lineTotal,
        });
      }

      let coupon = null;
      if (normalized.coupon) {
        const lockedCoupons = await tx.$queryRaw`
          SELECT id, code, discount_type AS "discountType",
            discount_value AS "discountValue", min_order_amount AS "minOrderAmount",
            max_discount_amount AS "maxDiscountAmount", start_at AS "startAt",
            end_at AS "endAt", usage_limit AS "usageLimit",
            used_count AS "usedCount", status::text AS status
          FROM coupons
          WHERE upper(code) = ${normalized.coupon.code}
          FOR UPDATE
        `;
        coupon = lockedCoupons[0] ?? null;
        const now = new Date();
        if (
          !coupon ||
          coupon.status !== 'ACTIVE' ||
          now < coupon.startAt ||
          now > coupon.endAt ||
          (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit)
        ) {
          throw new AppError(422, 'COUPON_INVALID', 'Coupon is invalid, expired, or has reached its usage limit.');
        }
      }

      const discountAmount = calculateDiscount(coupon, subtotal);
      const totalAmount = subtotal - discountAmount + shippingFee;
      const order = await tx.order.create({
        data: {
          customerId,
          sourceAddressId: address.id,
          status: 'PENDING_CONFIRMATION',
          paymentMethod: normalized.paymentMethod,
          paymentStatus: 'UNPAID',
          subtotal,
          discountAmount,
          shippingFee,
          totalAmount,
          couponId: coupon?.id ?? null,
          couponCodeSnapshot: coupon?.code ?? null,
          recipientNameSnapshot: address.recipientName,
          recipientPhoneSnapshot: address.recipientPhone,
          provinceSnapshot: address.province,
          wardSnapshot: address.ward,
          detailAddressSnapshot: address.detailAddress,
          idempotencyKey,
          requestHash,
          orderItems: { create: orderItems },
          statusHistories: {
            create: {
              oldStatus: null,
              newStatus: 'PENDING_CONFIRMATION',
              changedByAccountId: null,
              changedByNameSnapshot: 'System',
              reason: 'Customer placed the order.',
            },
          },
        },
      });

      const stockEvents = [];
      for (const item of normalized.items) {
        const variant = variantMap.get(item.variantId);
        const quantityAfter = variant.stockQuantity - item.quantity;
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stockQuantity: quantityAfter },
        });
        const adjustment = await tx.inventoryAdjustment.create({
          data: {
            variantId: item.variantId,
            orderId: order.id,
            sourceType: 'ORDER_CREATED',
            quantityBefore: variant.stockQuantity,
            quantityAfter,
          },
          select: { id: true },
        });
        stockEvents.push({
          adjustmentId: adjustment.id,
          variantId: variant.id,
          productId: variant.productId,
          productCode: variant.productCode,
          productName: variant.productName,
          size: variant.size,
          quantityBefore: variant.stockQuantity,
          quantityAfter,
        });
      }

      if (coupon) {
        const couponUpdate = await tx.coupon.updateMany({
          where: {
            id: coupon.id,
            status: 'ACTIVE',
            ...(coupon.usageLimit === null ? {} : { usedCount: { lt: coupon.usageLimit } }),
          },
          data: { usedCount: { increment: 1 } },
        });
        if (couponUpdate.count !== 1) {
          throw new AppError(409, 'COUPON_USAGE_LIMIT_REACHED', 'Coupon usage limit has been reached.');
        }
      }

      const day = new Date();
      day.setUTCHours(0, 0, 0, 0);
      await tx.businessStatistic.upsert({
        where: {
          statisticDate_metricType_dimensionType_dimensionKey: {
            statisticDate: day,
            metricType: 'DAILY_ORDER_COUNT',
            dimensionType: 'ALL',
            dimensionKey: 'ALL',
          },
        },
        create: {
          statisticDate: day,
          metricType: 'DAILY_ORDER_COUNT',
          dimensionType: 'ALL',
          dimensionKey: 'ALL',
          dimensionLabelSnapshot: 'All orders',
          metricValue: 1n,
        },
        update: { metricValue: { increment: 1n } },
      });

      for (const item of normalized.items) {
        if (!item.cartItemId) continue;
        await tx.cartItem.deleteMany({
          where: {
            id: item.cartItemId,
            variantId: item.variantId,
            updatedAt: new Date(item.cartItemUpdatedAt),
            cart: { customerId },
          },
        });
      }

      return { replayed: false, order: serializeOrder(order), orderRecord: order, stockEvents };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });

    if (!created.replayed) {
      await writePostCommitEvents(created.orderRecord, { id: customerId });
      const configuration = await prisma.systemConfiguration.findUnique({
        where: { configKey: 'low_stock_threshold' },
        select: { configValue: true },
      });
      const configuredThreshold = Number(configuration?.configValue ?? 5);
      const threshold = Number.isSafeInteger(configuredThreshold) && configuredThreshold >= 0
        ? configuredThreshold
        : 5;

      for (const stockEvent of created.stockEvents) {
        await notificationEvents.notifyInventoryThresholdCrossing({
          ...stockEvent,
          threshold,
        });
      }
    }
    return { replayed: created.replayed, order: created.order };
  } catch (error) {
    if (error?.code === 'P2002') {
      const concurrent = await findExistingOrder(customerId, idempotencyKey, requestHash);
      if (concurrent) return concurrent;
    }
    throw error;
  }
}


function serializeMoneyFields(order) {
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
    ...(order.codPayment ? { codPayment: order.codPayment ? {
      ...order.codPayment, amount: order.codPayment.amount.toString(),
    } : null } : {}),
  };
}


export async function reportCustomerBankTransfer(customerId, orderId) {
  const order = await prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw`
      SELECT id, order_code AS "orderCode", payment_method::text AS "paymentMethod",
             payment_status::text AS "paymentStatus", status::text AS status
      FROM orders
      WHERE id = ${orderId}::uuid AND customer_id = ${customerId}::uuid
      FOR UPDATE
    `;
    const current = rows[0];
    if (!current) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.');
    if (current.paymentMethod !== 'BANK_TRANSFER' || current.paymentStatus !== 'UNPAID' || ['CANCELLED', 'REJECTED'].includes(current.status)) {
      throw new AppError(409, 'BANK_TRANSFER_REPORT_NOT_ALLOWED', 'This order cannot receive a bank transfer report.');
    }
    await tx.bankTransferPayment.upsert({
      where: { orderId },
      create: { orderId, reportedAt: new Date(), reportedByCustomerId: customerId },
      update: { reportedAt: new Date(), reportedByCustomerId: customerId },
    });
    return current;
  });
  await notificationEvents.createAdminNotification({
    type: 'ORDER',
    title: 'Khách báo đã chuyển khoản',
    content: `Khách hàng đã báo chuyển khoản cho đơn ${order.orderCode}. Vui lòng đối chiếu sao kê ngân hàng.`,
    relatedEntityType: 'ORDER',
    relatedEntityId: orderId,
    eventKey: `BANK_TRANSFER_REPORTED:${orderId}`,
  });
  return { orderId, orderCode: order.orderCode, reported: true };
}

export async function listCustomerOrders(customerId, filters) {
  const where = {
    customerId,
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.paymentStatus ? { paymentStatus: filters.paymentStatus } : {}),
  };
  const skip = (filters.page - 1) * filters.limit;
  const [items, totalItems] = await prisma.$transaction([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: filters.limit,
      select: {
        id: true, orderCode: true, status: true, paymentMethod: true,
        paymentStatus: true, subtotal: true, discountAmount: true,
        shippingFee: true, totalAmount: true, createdAt: true,
        _count: { select: { orderItems: true } },
      },
    }),
    prisma.order.count({ where }),
  ]);
  return {
    items: items.map(({ _count, ...order }) => ({
      ...serializeMoneyFields(order),
      itemCount: _count.orderItems,
    })),
    pagination: {
      page: filters.page,
      limit: filters.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / filters.limit),
    },
  };
}

export async function getCustomerOrder(customerId, orderId) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, customerId },
    include: {
      orderItems: {
        select: {
          id: true, productCodeSnapshot: true, productNameSnapshot: true,
          shirtTypeSnapshot: true, sizeSnapshot: true, unitPrice: true,
          quantity: true, lineTotal: true,
        },
        orderBy: { id: 'asc' },
      },
      codPayment: {
        select: { amount: true, paidAt: true },
      },
      deliveryFailures: {
        select: {
          reason: true,
          attemptedAt: true,
          admin: { select: { fullName: true } },
        },
        orderBy: [{ attemptedAt: 'asc' }, { id: 'asc' }],
      },
    },
  });
  if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.');
  return serializeMoneyFields({
    ...order,
    canCancel: order.status === 'PENDING_CONFIRMATION',
  });
}

export async function getCustomerOrderStatusHistory(customerId, orderId) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, customerId },
    select: { id: true },
  });
  if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.');
  const histories = await prisma.orderStatusHistory.findMany({
    where: { orderId },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: {
      oldStatus: true, newStatus: true, changedByNameSnapshot: true,
      changedByAccount: { select: { role: true } },
      reason: true, createdAt: true,
    },
  });
  return histories.map((history) => ({
    oldStatus: history.oldStatus,
    newStatus: history.newStatus,
    changedByRole: history.changedByAccount?.role ?? 'SYSTEM',
    changedByName: history.changedByNameSnapshot,
    reason: history.reason,
    createdAt: history.createdAt,
  }));
}

async function writeCustomerCancellationEvents(order, customerId, reason) {
  await notificationEvents.writeAuditLog({
    actorAccountId: customerId,
    actorNameSnapshot: 'Customer',
    action: 'CUSTOMER_ORDER_CANCELLED',
    entityType: 'ORDER',
    entityId: order.id,
    entityLabelSnapshot: order.orderCode,
    result: 'SUCCESS',
    reason,
    oldData: { status: 'PENDING_CONFIRMATION' },
    newData: { status: 'CANCELLED' },
  });

  await notificationEvents.createCustomerNotification({
    accountId: customerId,
    type: 'ORDER_CANCELLED',
    title: 'Đơn hàng đã được hủy',
    content: `Đơn hàng ${order.orderCode} đã được hủy theo yêu cầu của bạn.`,
    relatedEntityType: 'ORDER',
    relatedEntityId: order.id,
    eventKey: `ORDER_CANCELLED:${order.id}`,
  });
}

export async function cancelCustomerOrder(customerId, orderId, reason) {
  const result = await prisma.$transaction(async (tx) => {
    const lockedOrders = await tx.$queryRaw`
      SELECT id, order_code AS "orderCode", status::text AS status
      FROM orders
      WHERE id = ${orderId}::uuid AND customer_id = ${customerId}::uuid
      FOR UPDATE
    `;
    const order = lockedOrders[0];
    if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.');
    if (order.status !== 'PENDING_CONFIRMATION') {
      throw new AppError(409, 'ORDER_STATUS_INVALID', 'Only orders awaiting confirmation can be cancelled.');
    }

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
        throw new AppError(409, 'INVENTORY_RESTORE_OVERFLOW', 'Restoring this order would exceed the supported stock quantity.');
      }
      await tx.productVariant.update({ where: { id: variantId }, data: { stockQuantity: quantityAfter } });
      await tx.inventoryAdjustment.create({
        data: {
          variantId, orderId, sourceType: 'ORDER_CANCELLED',
          quantityBefore: variant.stockQuantity, quantityAfter,
        },
      });
    }

    const coupon = await tx.order.findUnique({ where: { id: orderId }, select: { couponId: true } });
    if (coupon?.couponId) {
      const changed = await tx.coupon.updateMany({
        where: { id: coupon.couponId, usedCount: { gt: 0 } },
        data: { usedCount: { decrement: 1 } },
      });
      if (changed.count !== 1) throw new AppError(409, 'COUPON_USAGE_INCONSISTENT', 'Coupon usage could not be restored safely.');
    }

    await tx.order.update({ where: { id: orderId }, data: { status: 'CANCELLED' } });
    await tx.orderStatusHistory.create({
      data: {
        orderId, oldStatus: 'PENDING_CONFIRMATION', newStatus: 'CANCELLED',
        changedByAccountId: customerId, changedByNameSnapshot: 'Customer', reason,
      },
    });
    return { id: order.id, orderCode: order.orderCode };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });

  await writeCustomerCancellationEvents(result, customerId, reason);
  return result;
}
