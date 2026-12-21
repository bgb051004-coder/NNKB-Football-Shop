import { createHash } from 'node:crypto';
import { Prisma } from '@prisma/client';
import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';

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
  try {
    await prisma.notification.create({
      data: {
        recipientAccountId: customer.id,
        recipientRole: 'CUSTOMER',
        type: 'ORDER_CREATED',
        title: 'Đặt hàng thành công',
        content: `Đơn hàng ${order.orderCode} đã được tạo và đang chờ xác nhận.`,
        relatedEntityType: 'ORDER',
        relatedEntityId: order.id,
        eventKey: `ORDER_CREATED:${order.id}`,
      },
    });
  } catch (error) {
    console.error('Failed to write ORDER_CREATED notification.', error);
  }
}

export async function createCustomerOrder(customerId, idempotencyKey, body) {
  const normalized = normalizeRequest(body);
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
          paymentMethod: 'COD',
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

      for (const item of normalized.items) {
        const variant = variantMap.get(item.variantId);
        const quantityAfter = variant.stockQuantity - item.quantity;
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stockQuantity: quantityAfter },
        });
        await tx.inventoryAdjustment.create({
          data: {
            variantId: item.variantId,
            orderId: order.id,
            sourceType: 'ORDER_CREATED',
            quantityBefore: variant.stockQuantity,
            quantityAfter,
          },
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

      return { replayed: false, order: serializeOrder(order), orderRecord: order };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });

    if (!created.replayed) await writePostCommitEvents(created.orderRecord, { id: customerId });
    return { replayed: created.replayed, order: created.order };
  } catch (error) {
    if (error?.code === 'P2002') {
      const concurrent = await findExistingOrder(customerId, idempotencyKey, requestHash);
      if (concurrent) return concurrent;
    }
    throw error;
  }
}
