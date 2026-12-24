import prisma from '../../config/prisma.js';

const DEFAULT_LOW_STOCK_THRESHOLD = 5;
const LOW_STOCK_FILTER_LIMIT = 5;

async function getLowStockThreshold() {
  const configuration = await prisma.systemConfiguration.findUnique({
    where: { configKey: 'low_stock_threshold' },
    select: { configValue: true },
  });

  if (!configuration) return DEFAULT_LOW_STOCK_THRESHOLD;

  const value = Number(configuration.configValue);
  return Number.isSafeInteger(value) && value >= 0
    ? value
    : DEFAULT_LOW_STOCK_THRESHOLD;
}

function paginationFor(query, totalItems) {
  return {
    page: query.page,
    limit: query.limit,
    totalItems,
    totalPages: Math.ceil(totalItems / query.limit),
  };
}

export async function listAdminInventory(query) {
  const lowStockThreshold = await getLowStockThreshold();
  const where = {
    ...(query.productId ? { productId: query.productId } : {}),
    ...(query.size ? { size: { equals: query.size, mode: 'insensitive' } } : {}),
    ...(query.variantStatus ? { status: query.variantStatus } : {}),
    ...(query.productStatus ? { product: { status: query.productStatus } } : {}),
    ...(query.keyword ? {
      product: {
        ...(query.productStatus ? { status: query.productStatus } : {}),
        OR: [
          { name: { contains: query.keyword, mode: 'insensitive' } },
          { productCode: { contains: query.keyword, mode: 'insensitive' } },
        ],
      },
    } : {}),
    ...(query.lowStock ? { stockQuantity: { gt: 0, lt: LOW_STOCK_FILTER_LIMIT } } : {}),
    ...(query.outOfStock ? { stockQuantity: 0 } : {}),
  };

  const [totalItems, variants] = await Promise.all([
    prisma.productVariant.count({ where }),
    prisma.productVariant.findMany({
      where,
      select: {
        id: true,
        productId: true,
        size: true,
        stockQuantity: true,
        status: true,
        updatedAt: true,
        product: {
          select: {
            id: true,
            productCode: true,
            name: true,
            status: true,
          },
        },
      },
      orderBy: [
        { product: { name: 'asc' } },
        { size: 'asc' },
        { id: 'asc' },
      ],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ]);

  return {
    items: variants,
    pagination: paginationFor(query, totalItems),
    lowStockThreshold,
  };
}

export async function listAdminInventoryAdjustments(query) {
  const where = {
    ...(query.variantId ? { variantId: query.variantId } : {}),
    ...(query.productId ? { variant: { productId: query.productId } } : {}),
    ...(query.sourceType ? { sourceType: query.sourceType } : {}),
    ...(query.from || query.to ? {
      createdAt: {
        ...(query.from ? { gte: query.from } : {}),
        ...(query.to ? { lte: query.to } : {}),
      },
    } : {}),
  };

  const [totalItems, adjustments] = await Promise.all([
    prisma.inventoryAdjustment.count({ where }),
    prisma.inventoryAdjustment.findMany({
      where,
      select: {
        id: true,
        variantId: true,
        quantityBefore: true,
        quantityAfter: true,
        sourceType: true,
        adminId: true,
        orderId: true,
        createdAt: true,
        variant: {
          select: {
            size: true,
            product: {
              select: {
                id: true,
                productCode: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: [
        { createdAt: 'desc' },
        { id: 'desc' },
      ],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ]);

  return {
    items: adjustments.map(({ variant, ...adjustment }) => ({
      ...adjustment,
      product: variant.product,
      size: variant.size,
    })),
    pagination: paginationFor(query, totalItems),
  };
}
