import prisma from '../../config/prisma.js';

const DEFAULT_LOW_STOCK_THRESHOLD = 5;

function parseDate(value) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

function shiftDate(date, days) {
  const shifted = new Date(date);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted;
}

function bucketKey(date, period) {
  const day = formatDate(date);
  return period === 'month' ? day.slice(0, 7) : day;
}

function buildBuckets(from, to, period) {
  const buckets = [];
  let cursor = period === 'month'
    ? new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), 1))
    : new Date(from);
  while (cursor <= to) {
    const key = bucketKey(cursor, period);
    if (buckets[buckets.length - 1] !== key) buckets.push(key);
    cursor = period === 'month'
      ? new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1))
      : shiftDate(cursor, 1);
  }
  return buckets;
}

function toSafeCount(value) {
  const number = Number(value);
  return Number.isSafeInteger(number) ? number : value.toString();
}

async function getDateRange(query) {
  if (query.from) {
    return {
      from: parseDate(query.from),
      to: parseDate(query.to),
    };
  }

  const now = new Date();
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const from = query.period === 'month'
    ? new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth() - 5, 1))
    : shiftDate(to, -6);
  return { from, to };
}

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

export async function getAdminDashboard(query) {
  const { from, to } = await getDateRange(query);
  const toExclusive = shiftDate(to, 1);
  const period = query.period;
  const [statistics, orderStatuses, lowStockThreshold, activeVariantCount, lowStockCount, outOfStockCount] = await Promise.all([
    prisma.businessStatistic.findMany({
      where: {
        statisticDate: { gte: from, lt: toExclusive },
        metricType: { in: ['DAILY_REVENUE', 'DAILY_ORDER_COUNT', 'DAILY_PRODUCT_SALES'] },
      },
      select: {
        statisticDate: true,
        metricType: true,
        dimensionType: true,
        dimensionKey: true,
        dimensionLabelSnapshot: true,
        metricValue: true,
      },
      orderBy: [{ statisticDate: 'asc' }, { dimensionKey: 'asc' }],
    }),
    prisma.order.groupBy({
      by: ['status'],
      _count: { _all: true },
    }),
    getLowStockThreshold(),
    prisma.productVariant.count({
      where: { status: 'ACTIVE', product: { status: 'ACTIVE' } },
    }),
    getLowStockThreshold().then((threshold) => prisma.productVariant.count({
      where: {
        status: 'ACTIVE',
        stockQuantity: { gt: 0, lte: threshold },
        product: { status: 'ACTIVE' },
      },
    })),
    prisma.productVariant.count({
      where: {
        status: 'ACTIVE',
        stockQuantity: 0,
        product: { status: 'ACTIVE' },
      },
    }),
  ]);

  const buckets = buildBuckets(from, to, period);
  const revenue = new Map(buckets.map((key) => [key, 0n]));
  const orders = new Map(buckets.map((key) => [key, 0n]));
  const products = new Map();

  for (const item of statistics) {
    const key = bucketKey(item.statisticDate, period);
    if (item.metricType === 'DAILY_REVENUE' && item.dimensionType === 'ALL' && item.dimensionKey === 'ALL') {
      revenue.set(key, (revenue.get(key) ?? 0n) + item.metricValue);
    } else if (item.metricType === 'DAILY_ORDER_COUNT' && item.dimensionType === 'ALL' && item.dimensionKey === 'ALL') {
      orders.set(key, (orders.get(key) ?? 0n) + item.metricValue);
    } else if (item.metricType === 'DAILY_PRODUCT_SALES' && item.dimensionType === 'PRODUCT') {
      const existing = products.get(item.dimensionKey) ?? {
        productId: item.dimensionKey,
        productName: item.dimensionLabelSnapshot,
        quantity: 0n,
      };
      existing.quantity += item.metricValue;
      products.set(item.dimensionKey, existing);
    }
  }

  const orderStatusCounts = Object.fromEntries(
    orderStatuses.map((item) => [item.status, item._count._all])
  );
  for (const status of ['PENDING_CONFIRMATION', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'SHIPPING', 'DELIVERED']) {
    orderStatusCounts[status] ??= 0;
  }

  return {
    period: {
      type: period,
      from: formatDate(from),
      to: formatDate(to),
    },
    trends: buckets.map((key) => ({
      bucket: key,
      revenue: (revenue.get(key) ?? 0n).toString(),
      orderCount: toSafeCount(orders.get(key) ?? 0n),
    })),
    topProducts: [...products.values()]
      .sort((a, b) => a.quantity === b.quantity ? a.productName.localeCompare(b.productName) : a.quantity > b.quantity ? -1 : 1)
      .slice(0, 5)
      .map((item) => ({
        productId: item.productId,
        productName: item.productName,
        quantitySold: toSafeCount(item.quantity),
      })),
    inventory: {
      activeVariantCount,
      lowStockThreshold,
      lowStockVariantCount: lowStockCount,
      outOfStockVariantCount: outOfStockCount,
    },
    orderStatusCounts,
  };
}
