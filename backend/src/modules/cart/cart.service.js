import { createHash } from 'node:crypto';
import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';

function normalizeItems(items) {
  const quantities = new Map();
  for (const item of items) {
    quantities.set(item.variantId, (quantities.get(item.variantId) || 0) + item.quantity);
  }
  return [...quantities.entries()]
    .map(([variantId, quantity]) => ({ variantId, quantity }))
    .sort((a, b) => a.variantId.localeCompare(b.variantId));
}

function hashRequest(items) {
  return createHash('sha256').update(JSON.stringify(items)).digest('hex');
}

function itemWarning(item) {
  if (item.product.status !== 'ACTIVE') {
    return ['PRODUCT_INACTIVE', 'Sản phẩm hiện không kinh doanh.'];
  }
  if (item.variant.status !== 'ACTIVE') {
    return ['VARIANT_INACTIVE', 'Kích thước này hiện không khả dụng.'];
  }
  if (item.quantity > item.variant.stockQuantity) {
    return ['INSUFFICIENT_STOCK', 'Số lượng trong giỏ vượt quá tồn kho hiện tại.'];
  }
  return [null, null];
}

async function getCartSnapshot(db, customerId) {
  const cart = await db.cart.findUnique({
    where: { customerId },
    include: {
      items: {
        orderBy: { createdAt: 'asc' },
        include: {
          variant: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  price: true,
                  status: true,
                  shirtType: true,
                  images: {
                    orderBy: [{ isPrimary: 'desc' }, { displayOrder: 'asc' }],
                    take: 1,
                    select: { imageUrl: true },
                  },
                  team: { select: { name: true } },
                  category: { select: { name: true } },
                  season: { select: { name: true } },
                },
              },
            },
          },
        },
      },
    },
  });

  const items = (cart?.items ?? []).map((cartItem) => {
    const item = {
      cartItemId: cartItem.id,
      variantId: cartItem.variantId,
      productId: cartItem.variant.productId,
      productName: cartItem.variant.product.name,
      size: cartItem.variant.size,
      quantity: cartItem.quantity,
      unitPrice: cartItem.variant.product.price,
      lineTotal: cartItem.variant.product.price * cartItem.quantity,
      product: cartItem.variant.product,
      variant: cartItem.variant,
    };
    const [warningCode, warningMessage] = itemWarning(item);
    return {
      cartItemId: item.cartItemId,
      cartItemUpdatedAt: cartItem.updatedAt.toISOString(),
      variantId: item.variantId,
      productId: item.productId,
      productName: item.productName,
      imageUrl: item.product.images?.[0]?.imageUrl || null,
      teamName: item.product.team?.name || item.product.category?.name || '',
      seasonName: item.product.season?.name || '',
      shirtType: item.product.shirtType,
      size: item.size,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.lineTotal,
      canCheckout: warningCode === null,
      warningCode,
      warningMessage,
    };
  });

  const warnings = items
    .filter((item) => item.warningCode)
    .map(({ variantId, warningCode, warningMessage }) => ({
      variantId, warningCode, warningMessage,
    }));
  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  return { items, subtotal, warnings };
}

async function ensureCart(tx, customerId) {
  const cart = await tx.cart.upsert({
    where: { customerId },
    create: { customerId },
    update: {},
    select: { id: true },
  });
  await tx.$queryRaw`SELECT id FROM carts WHERE id = ${cart.id}::uuid FOR UPDATE`;
  return cart;
}

export async function getCustomerCart(customerId) {
  return getCartSnapshot(prisma, customerId);
}

export async function addCustomerCartItem(customerId, variantId, quantity) {
  return prisma.$transaction(async (tx) => {
    const cart = await ensureCart(tx, customerId);
    const variant = await tx.productVariant.findUnique({
      where: { id: variantId },
      select: {
        status: true,
        product: { select: { status: true } },
      },
    });
    if (!variant || variant.status !== 'ACTIVE' || variant.product.status !== 'ACTIVE') {
      throw new AppError(422, 'VARIANT_UNAVAILABLE', 'Product or variant is not available.');
    }

    const existing = await tx.cartItem.findUnique({
      where: { cartId_variantId: { cartId: cart.id, variantId } },
      select: { id: true, quantity: true },
    });
    if (existing) {
      const nextQuantity = existing.quantity + quantity;
      if (!Number.isSafeInteger(nextQuantity) || nextQuantity > 2147483647) {
        throw new AppError(422, 'CART_QUANTITY_INVALID', 'Cart quantity is too large.');
      }
      await tx.cartItem.update({ where: { id: existing.id }, data: { quantity: nextQuantity } });
    } else {
      await tx.cartItem.create({ data: { cartId: cart.id, variantId, quantity } });
    }
    return getCartSnapshot(tx, customerId);
  });
}

export async function updateCustomerCartItem(customerId, cartItemId, quantity) {
  return prisma.$transaction(async (tx) => {
    const cart = await tx.cart.findUnique({ where: { customerId }, select: { id: true } });
    if (!cart) throw new AppError(404, 'CART_ITEM_NOT_FOUND', 'Cart item was not found.');
    const updated = await tx.cartItem.updateMany({
      where: { id: cartItemId, cartId: cart.id },
      data: { quantity },
    });
    if (updated.count !== 1) {
      throw new AppError(404, 'CART_ITEM_NOT_FOUND', 'Cart item was not found.');
    }
    return getCartSnapshot(tx, customerId);
  });
}

export async function deleteCustomerCartItem(customerId, cartItemId) {
  const cart = await prisma.cart.findUnique({ where: { customerId }, select: { id: true } });
  if (!cart) return;
  await prisma.cartItem.deleteMany({ where: { id: cartItemId, cartId: cart.id } });
}

export async function clearCustomerCart(customerId) {
  const cart = await prisma.cart.findUnique({ where: { customerId }, select: { id: true } });
  if (!cart) return;
  await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
}

export async function syncCustomerCart(customerId, idempotencyKey, input) {
  const normalized = normalizeItems(input.items);
  const requestHash = hashRequest(normalized);

  return prisma.$transaction(async (tx) => {
    await ensureCart(tx, customerId);
    const existing = await tx.cartSyncRequest.findUnique({
      where: { customerId_idempotencyKey: { customerId, idempotencyKey } },
    });
    if (existing) {
      if (existing.requestHash !== requestHash) {
        throw new AppError(409, 'IDEMPOTENCY_KEY_REUSED', 'Idempotency-Key was already used with a different request.');
      }
      return existing.responseSnapshot;
    }

    const variantIds = normalized.map((item) => item.variantId);
    const variants = variantIds.length
      ? await tx.productVariant.findMany({
          where: { id: { in: variantIds } },
          select: {
            id: true,
            status: true,
            product: { select: { status: true } },
          },
        })
      : [];
    const variantMap = new Map(variants.map((variant) => [variant.id, variant]));
    const warnings = [];

    const cart = await tx.cart.findUnique({ where: { customerId }, select: { id: true } });
    for (const item of normalized) {
      const variant = variantMap.get(item.variantId);
      if (!variant) {
        warnings.push({ variantId: item.variantId, warningCode: 'VARIANT_INACTIVE', warningMessage: 'Kích thước không còn tồn tại.' });
        continue;
      }
      if (variant.product.status !== 'ACTIVE') {
        warnings.push({ variantId: item.variantId, warningCode: 'PRODUCT_INACTIVE', warningMessage: 'Sản phẩm hiện không kinh doanh.' });
        continue;
      }
      if (variant.status !== 'ACTIVE') {
        warnings.push({ variantId: item.variantId, warningCode: 'VARIANT_INACTIVE', warningMessage: 'Kích thước này hiện không khả dụng.' });
        continue;
      }
      const current = await tx.cartItem.findUnique({
        where: { cartId_variantId: { cartId: cart.id, variantId: item.variantId } },
        select: { id: true, quantity: true },
      });
      const nextQuantity = (current?.quantity ?? 0) + item.quantity;
      if (!Number.isSafeInteger(nextQuantity) || nextQuantity > 2147483647) {
        throw new AppError(422, 'CART_QUANTITY_INVALID', 'Cart quantity is too large.');
      }
      if (current) {
        await tx.cartItem.update({ where: { id: current.id }, data: { quantity: nextQuantity } });
      } else {
        await tx.cartItem.create({ data: { cartId: cart.id, variantId: item.variantId, quantity: item.quantity } });
      }
    }

    const snapshot = await getCartSnapshot(tx, customerId);
    const responseSnapshot = { ...snapshot, warnings: [...warnings, ...snapshot.warnings] };
    await tx.cartSyncRequest.create({
      data: { customerId, idempotencyKey, requestHash, responseSnapshot },
    });
    return responseSnapshot;
  }, { isolationLevel: 'Serializable' });
}
