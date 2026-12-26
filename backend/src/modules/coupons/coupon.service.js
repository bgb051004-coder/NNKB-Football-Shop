import { Prisma } from '@prisma/client';
import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';

function moneyString(value) {
  return value === null || value === undefined ? null : value.toString();
}
function serializeCoupon(coupon) {
  return {
    ...coupon,
    discountValue: moneyString(coupon.discountValue),
    minOrderAmount: moneyString(coupon.minOrderAmount),
    maxDiscountAmount: moneyString(coupon.maxDiscountAmount),
  };
}
function pagination(query, totalItems) {
  return { page: query.page, limit: query.limit, totalItems, totalPages: Math.ceil(totalItems / query.limit) };
}
function validateMergedCoupon(value, usedCount = 0) {
  if (value.startAt >= value.endAt) throw new AppError(422, 'COUPON_DATE_RANGE_INVALID', 'Coupon startAt must be earlier than endAt.');
  if (value.discountValue <= 0n || value.minOrderAmount < 0n || (value.maxDiscountAmount !== null && value.maxDiscountAmount < 0n)) {
    throw new AppError(422, 'COUPON_AMOUNT_INVALID', 'Coupon discount and order amounts are invalid.');
  }
  if (value.discountType === 'PERCENTAGE' && value.discountValue > 100n) {
    throw new AppError(422, 'COUPON_PERCENTAGE_INVALID', 'Percentage discount cannot exceed 100.');
  }
  if (value.discountType === 'FIXED_AMOUNT' && value.maxDiscountAmount !== null) {
    throw new AppError(422, 'COUPON_MAX_DISCOUNT_INVALID', 'maxDiscountAmount is only valid for percentage discounts.');
  }
  if (value.usageLimit !== null && value.usageLimit < usedCount) {
    throw new AppError(409, 'COUPON_USAGE_LIMIT_TOO_LOW', 'usageLimit cannot be lower than usedCount.');
  }
}

export async function listPublicCoupons(query) {
  const now = new Date();
  // Usage exhaustion is checked with a column-to-column comparison in SQL.
  const rows = await prisma.$queryRaw`
    SELECT id, code, description, discount_type AS "discountType",
      discount_value AS "discountValue", min_order_amount AS "minOrderAmount",
      max_discount_amount AS "maxDiscountAmount", start_at AS "startAt", end_at AS "endAt"
    FROM coupons
    WHERE status = 'ACTIVE'::coupon_status AND start_at <= ${now} AND end_at >= ${now}
      AND (usage_limit IS NULL OR used_count < usage_limit)
    ORDER BY end_at ASC, id ASC
    LIMIT ${query.limit} OFFSET ${(query.page - 1) * query.limit}
  `;
  const count = await prisma.$queryRaw`
    SELECT count(*)::int AS total FROM coupons
    WHERE status = 'ACTIVE'::coupon_status AND start_at <= ${now} AND end_at >= ${now}
      AND (usage_limit IS NULL OR used_count < usage_limit)
  `;
  return { items: rows.map(serializeCoupon), pagination: pagination(query, count[0].total) };
}

export async function validateCustomerCoupon(customerId, rawCode, cartItemIds) {
  const code = rawCode.trim().toUpperCase();
  const cart = await prisma.cart.findUnique({
    where: { customerId },
    include: { items: { include: { variant: { include: { product: { select: { price: true, status: true } } } } } } },
  });
  if (!cart || cart.items.length === 0) throw new AppError(422, 'CART_EMPTY', 'Add products to your cart before applying a coupon.');
  const selectedItems = Array.isArray(cartItemIds)
    ? cart.items.filter((item) => cartItemIds.includes(item.id))
    : cart.items;
  if (Array.isArray(cartItemIds) && selectedItems.length !== cartItemIds.length) {
    throw new AppError(422, 'CART_SELECTION_INVALID', 'One or more selected cart items are no longer available.');
  }
  if (selectedItems.length === 0) throw new AppError(422, 'CART_EMPTY', 'Select products before applying a coupon.');
  let subtotal = 0n;
  for (const item of selectedItems) {
    if (item.variant.status !== 'ACTIVE' || item.variant.product.status !== 'ACTIVE' || item.quantity > item.variant.stockQuantity) {
      throw new AppError(422, 'CART_NOT_CHECKOUT_READY', 'Cart contains unavailable or out-of-stock items.');
    }
    subtotal += BigInt(item.variant.product.price) * BigInt(item.quantity);
  }
  const coupon = await prisma.coupon.findFirst({ where: { code: { equals: code, mode: 'insensitive' } } });
  if (!coupon) throw new AppError(404, 'COUPON_NOT_FOUND', 'Coupon was not found.');
  const now = new Date();
  if (coupon.status !== 'ACTIVE') throw new AppError(409, 'COUPON_INACTIVE', 'Coupon is inactive.');
  if (now < coupon.startAt) throw new AppError(409, 'COUPON_NOT_STARTED', 'Coupon is not available yet.');
  if (now > coupon.endAt) throw new AppError(409, 'COUPON_EXPIRED', 'Coupon has expired.');
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) throw new AppError(409, 'COUPON_EXHAUSTED', 'Coupon usage limit has been reached.');
  if (subtotal < coupon.minOrderAmount) throw new AppError(422, 'MIN_ORDER_AMOUNT_NOT_MET', 'Cart subtotal does not meet the coupon minimum.');
  let discount = coupon.discountType === 'PERCENTAGE'
    ? (subtotal * coupon.discountValue) / 100n
    : coupon.discountValue;
  if (coupon.maxDiscountAmount !== null && discount > coupon.maxDiscountAmount) discount = coupon.maxDiscountAmount;
  if (discount > subtotal) discount = subtotal;
  return {
    coupon: {
      id: coupon.id, code: coupon.code, discountType: coupon.discountType,
      discountValue: coupon.discountValue.toString(), discountAmount: discount.toString(),
      minOrderAmount: coupon.minOrderAmount.toString(),
      maxDiscountAmount: moneyString(coupon.maxDiscountAmount), endAt: coupon.endAt,
    },
    subtotal: subtotal.toString(),
  };
}

export async function listAdminCoupons(query) {
  const where = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.discountType ? { discountType: query.discountType } : {}),
    ...(query.keyword ? { code: { contains: query.keyword, mode: 'insensitive' } } : {}),
  };
  const orderBy = query.sort === 'newest' ? [{ createdAt: 'desc' }, { id: 'asc' }]
    : query.sort === 'oldest' ? [{ createdAt: 'asc' }, { id: 'asc' }]
      : [{ endAt: 'asc' }, { id: 'asc' }];
  const [totalItems, rows] = await Promise.all([
    prisma.coupon.count({ where }),
    prisma.coupon.findMany({ where, orderBy, skip: (query.page - 1) * query.limit, take: query.limit }),
  ]);
  return { items: rows.map(serializeCoupon), pagination: pagination(query, totalItems) };
}

export async function getAdminCoupon(couponId) {
  const coupon = await prisma.coupon.findUnique({ where: { id: couponId } });
  if (!coupon) throw new AppError(404, 'COUPON_NOT_FOUND', 'Coupon was not found.');
  return serializeCoupon(coupon);
}

export async function createAdminCoupon(input) {
  const code = input.code.trim().toUpperCase();
  const data = {
    ...input, code, discountValue: BigInt(input.discountValue),
    minOrderAmount: BigInt(input.minOrderAmount),
    maxDiscountAmount: input.maxDiscountAmount == null ? null : BigInt(input.maxDiscountAmount),
    startAt: new Date(input.startAt), endAt: new Date(input.endAt),
    usageLimit: input.usageLimit ?? null, usedCount: 0, status: 'ACTIVE',
  };
  validateMergedCoupon(data);
  try {
    return serializeCoupon(await prisma.coupon.create({ data }));
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppError(409, 'COUPON_CODE_EXISTS', 'Coupon code already exists.');
    }
    throw error;
  }
}

export async function updateAdminCoupon(couponId, input) {
  return prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw`SELECT * FROM coupons WHERE id = ${couponId}::uuid FOR UPDATE`;
    const current = locked[0];
    if (!current) throw new AppError(404, 'COUPON_NOT_FOUND', 'Coupon was not found.');
    const merged = {
      description: input.description === undefined ? current.description : input.description,
      discountType: input.discountType ?? current.discount_type,
      discountValue: input.discountValue === undefined ? current.discount_value : BigInt(input.discountValue),
      minOrderAmount: input.minOrderAmount === undefined ? current.min_order_amount : BigInt(input.minOrderAmount),
      maxDiscountAmount: input.maxDiscountAmount === undefined ? current.max_discount_amount : input.maxDiscountAmount === null ? null : BigInt(input.maxDiscountAmount),
      startAt: input.startAt === undefined ? current.start_at : new Date(input.startAt),
      endAt: input.endAt === undefined ? current.end_at : new Date(input.endAt),
      usageLimit: input.usageLimit === undefined ? current.usage_limit : input.usageLimit,
    };
    validateMergedCoupon(merged, current.used_count);
    const updated = await tx.coupon.update({ where: { id: couponId }, data: {
      description: merged.description, discountType: merged.discountType,
      discountValue: merged.discountValue, minOrderAmount: merged.minOrderAmount,
      maxDiscountAmount: merged.maxDiscountAmount, startAt: merged.startAt,
      endAt: merged.endAt, usageLimit: merged.usageLimit,
    } });
    return serializeCoupon(updated);
  });
}

export async function updateAdminCouponStatus(couponId, status) {
  return prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw`SELECT * FROM coupons WHERE id = ${couponId}::uuid FOR UPDATE`;
    const coupon = rows[0];
    if (!coupon) throw new AppError(404, 'COUPON_NOT_FOUND', 'Coupon was not found.');
    if (status === 'ACTIVE') {
      const now = new Date();
      if (coupon.end_at < now) throw new AppError(409, 'COUPON_EXPIRED', 'Expired coupon cannot be activated.');
      if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) throw new AppError(409, 'COUPON_EXHAUSTED', 'Exhausted coupon cannot be activated.');
      validateMergedCoupon({
        discountType: coupon.discount_type, discountValue: coupon.discount_value,
        minOrderAmount: coupon.min_order_amount, maxDiscountAmount: coupon.max_discount_amount,
        startAt: coupon.start_at, endAt: coupon.end_at, usageLimit: coupon.usage_limit,
      }, coupon.used_count);
    }
    const updated = await tx.coupon.update({ where: { id: couponId }, data: { status } });
    return serializeCoupon(updated);
  });
}
