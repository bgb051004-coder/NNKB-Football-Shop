import { createHash, randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import prisma from '../src/config/prisma.js';
import { normalizeCatalogName } from '../src/modules/catalog/name-normalization.js';

const SHIPPING_FEE = 30000n;
function dayOffset(days) {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

async function ensureCatalog(model, entries) {
  const records = [];
  for (const entry of entries) {
    const normalizedName = normalizeCatalogName(entry.name);
    const record = await model.upsert({
      where: { normalizedName },
      update: {
        name: entry.name,
        description: entry.description,
        ...(entry.teamType ? { teamType: entry.teamType } : {}),
        status: 'ACTIVE',
      },
      create: {
        name: entry.name,
        normalizedName,
        description: entry.description,
        ...(entry.teamType ? { teamType: entry.teamType } : {}),
        status: 'ACTIVE',
      },
    });
    records.push(record);
  }
  return records;
}

async function ensureSeason(tx, name, startYear, endYear, seasonType = 'CLUB') {
  const existing = await tx.season.findFirst({ where: { name, seasonType } });
  if (existing) {
    return tx.season.update({
      where: { id: existing.id },
      data: { description: 'DEMO - dữ liệu mẫu quản trị', seasonType, startYear, endYear, status: 'ACTIVE' },
    });
  }
  return tx.season.create({
    data: { name, description: 'DEMO - dữ liệu mẫu quản trị', seasonType, startYear, endYear, status: 'ACTIVE' },
  });
}

async function main() {
  const requiredDelegates = {
    category: ['upsert'],
    team: ['upsert'],
    season: ['findFirst', 'create', 'update'],
    product: ['upsert'],
    productVariant: ['findUnique', 'create', 'update'],
    account: ['upsert', 'findFirst'],
    address: ['findFirst', 'create'],
    order: ['findUnique', 'create'],
    inventoryAdjustment: ['create'],
    cODPayment: ['create'],
    businessStatistic: ['findUnique', 'create'],
  };
  for (const [delegateName, methods] of Object.entries(requiredDelegates)) {
    const delegate = prisma[delegateName];
    const missingMethods = methods.filter((method) => typeof delegate?.[method] !== 'function');
    if (missingMethods.length > 0) {
      throw new Error(
        `Prisma Client thiếu delegate ${delegateName} hoặc phương thức ${missingMethods.join(', ')}. `
        + 'Hãy chạy npm run prisma:dev:generate rồi thử lại.'
      );
    }
  }

  const passwordHash = await bcrypt.hash(randomUUID(), 10);
  const result = await prisma.$transaction(async (tx) => {
    const categories = await ensureCatalog(tx.category, [
      { name: 'CLB', description: 'Danh mục áo câu lạc bộ.' },
      { name: 'ĐTQG', description: 'Danh mục áo đội tuyển quốc gia.' },
    ]);
    const teams = await ensureCatalog(tx.team, [
      { name: 'Manchester City', description: 'Đội bóng mẫu.', teamType: 'CLUB' },
      { name: 'Real Madrid', description: 'Đội bóng mẫu.', teamType: 'CLUB' },
      { name: 'Việt Nam', description: 'Đội tuyển mẫu.', teamType: 'NATIONAL' },
    ]);
    const seasons = [];
    seasons.push(await ensureSeason(tx, '2025/26', 2025, 2026, 'CLUB'));
    seasons.push(await ensureSeason(tx, '2026/27', 2026, 2027, 'CLUB'));
    seasons.push(await ensureSeason(tx, '2026', 2026, 2026, 'NATIONAL'));

    const productsInput = [
      { productCode: 'DEMO-001', price: 890000, shirtType: 'HOME', categoryIndex: 0, teamIndex: 0, seasonIndex: 0 },
      { productCode: 'DEMO-002', price: 920000, shirtType: 'AWAY', categoryIndex: 0, teamIndex: 1, seasonIndex: 0 },
      { productCode: 'DEMO-003', price: 650000, shirtType: 'HOME', categoryIndex: 1, teamIndex: 2, seasonIndex: 2 },
      { productCode: 'DEMO-004', price: 590000, shirtType: 'AWAY', categoryIndex: 0, teamIndex: 0, seasonIndex: 0 },
      { productCode: 'DEMO-005', price: 850000, shirtType: 'HOME', categoryIndex: 0, teamIndex: 1, seasonIndex: 1 },
    ];
    const products = [];
    for (const input of productsInput) {
      const team = teams[input.teamIndex];
      const season = seasons[input.seasonIndex];
      const name = `${team.name} ${season.name} ${input.shirtType}`;
      const product = await tx.product.upsert({
        where: { productCode: input.productCode },
        update: {
          name,
          price: input.price,
          shirtType: input.shirtType,
          status: 'ACTIVE',
          categoryId: categories[input.categoryIndex].id,
          teamId: team.id,
          seasonId: season.id,
          description: 'Sản phẩm DEMO phục vụ kiểm thử giao diện quản trị.',
        },
        create: {
          productCode: input.productCode,
          name,
          price: input.price,
          shirtType: input.shirtType,
          status: 'ACTIVE',
          categoryId: categories[input.categoryIndex].id,
          teamId: team.id,
          seasonId: season.id,
          description: 'Sản phẩm DEMO phục vụ kiểm thử giao diện quản trị.',
        },
      });
      products.push(product);
    }

    const variants = [];
    for (let i = 0; i < products.length; i += 1) {
      for (const size of ['M', 'L']) {
        const existing = await tx.productVariant.findUnique({
          where: { productId_size: { productId: products[i].id, size } },
        });
        const variant = existing ?? await tx.productVariant.create({
          data: {
            productId: products[i].id,
            size,
            stockQuantity: size === 'M' ? [10, 4, 8, 15, 25][i] : 12,
            status: 'ACTIVE',
          },
        });
        variants.push(variant);
      }
    }

    const customers = [];
    const customerSpecs = [
      ['demo.customer01@nnkb.test', 'DEMO - Nguyễn Minh Anh', '0900000101'],
      ['demo.customer02@nnkb.test', 'DEMO - Trần Quốc Bảo', '0900000102'],
      ['demo.customer03@nnkb.test', 'DEMO - Lê Hoàng Nam', '0900000103'],
    ];
    for (const [email, fullName, phone] of customerSpecs) {
      const customer = await tx.account.upsert({
        where: { email },
        update: { fullName, phone, role: 'CUSTOMER', status: 'ACTIVE' },
        create: {
          email, fullName, phone, passwordHash,
          role: 'CUSTOMER', status: 'ACTIVE',
        },
      });
      customers.push(customer);
    }

    const addresses = [];
    for (let i = 0; i < customers.length; i += 1) {
      const address = await tx.address.findFirst({
        where: { customerId: customers[i].id, detailAddress: `DEMO - Số ${i + 1}, đường mẫu` },
      }) ?? await tx.address.create({
        data: {
          customerId: customers[i].id,
          recipientName: customers[i].fullName,
          recipientPhone: customerSpecs[i][2],
          province: 'Hà Nội',
          ward: 'Phường Cầu Giấy',
          detailAddress: `DEMO - Số ${i + 1}, đường mẫu`,
          isDefault: true,
        },
      });
      addresses.push(address);
    }

    const admin = await tx.account.findFirst({
      where: { email: 'admin@nnkb.test', role: 'ADMIN', status: 'ACTIVE' },
      select: { id: true, fullName: true },
    });
    if (!admin) {
      throw new Error('Không tìm thấy Admin hoạt động admin@nnkb.test. Hãy provision Admin trước khi seed.');
    }

    const orderSpecs = [
      { key: 'pending', status: 'PENDING_CONFIRMATION', customer: 0, product: 0, quantity: 1, days: -1 },
      { key: 'confirmed', status: 'CONFIRMED', customer: 1, product: 1, quantity: 1, days: -2 },
      { key: 'rejected', status: 'REJECTED', customer: 2, product: 2, quantity: 1, days: -3 },
      { key: 'cancelled', status: 'CANCELLED', customer: 0, product: 3, quantity: 1, days: -4 },
      { key: 'shipping', status: 'SHIPPING', customer: 1, product: 4, quantity: 1, days: -2 },
      { key: 'delivered-recent', status: 'DELIVERED', customer: 2, product: 0, quantity: 3, days: -1 },
      { key: 'delivered-history', status: 'DELIVERED', customer: 0, product: 0, quantity: 2, days: -65 },
    ];

    let createdOrders = 0;
    for (const spec of orderSpecs) {
      const customer = customers[spec.customer];
      const existing = await tx.order.findUnique({
        where: {
          customerId_idempotencyKey: {
            customerId: customer.id,
            idempotencyKey: `DEMO-${spec.key}`,
          },
        },
      });
      if (existing) continue;

      const product = products[spec.product];
      const variant = variants[spec.product * 2];
      const subtotal = BigInt(product.price) * BigInt(spec.quantity);
      const totalAmount = subtotal + SHIPPING_FEE;
      const createdAt = dayOffset(spec.days);
      const order = await tx.order.create({
        data: {
          customerId: customer.id,
          sourceAddressId: addresses[spec.customer].id,
          status: spec.status,
          paymentMethod: 'COD',
          paymentStatus: spec.status === 'DELIVERED' ? 'PAID' : 'UNPAID',
          subtotal,
          discountAmount: 0n,
          shippingFee: SHIPPING_FEE,
          totalAmount,
          recipientNameSnapshot: addresses[spec.customer].recipientName,
          recipientPhoneSnapshot: addresses[spec.customer].recipientPhone,
          provinceSnapshot: addresses[spec.customer].province,
          wardSnapshot: addresses[spec.customer].ward,
          detailAddressSnapshot: addresses[spec.customer].detailAddress,
          idempotencyKey: `DEMO-${spec.key}`,
          requestHash: createHash('sha256').update(`NNKB-DEMO-${spec.key}`).digest('hex'),
          createdAt,
          updatedAt: createdAt,
          orderItems: {
            create: {
              productId: product.id,
              variantId: variant.id,
              productCodeSnapshot: product.productCode,
              productNameSnapshot: product.name,
              shirtTypeSnapshot: product.shirtType,
              sizeSnapshot: variant.size,
              unitPrice: product.price,
              quantity: spec.quantity,
              lineTotal: subtotal,
            },
          },
          statusHistories: {
            create: {
              oldStatus: null,
              newStatus: spec.status,
              changedByAccountId: spec.status === 'PENDING_CONFIRMATION' ? null : admin.id,
              changedByNameSnapshot: spec.status === 'PENDING_CONFIRMATION' ? 'DEMO - Khách hàng' : admin.fullName,
              reason: 'DEMO - dữ liệu mẫu trạng thái đơn hàng',
              createdAt,
            },
          },
        },
      });

      const currentVariant = await tx.productVariant.findUnique({
        where: { id: variant.id },
        select: { stockQuantity: true },
      });
      if (!currentVariant) throw new Error(`Không tìm thấy biến thể cho đơn DEMO ${spec.key}`);
      const before = currentVariant.stockQuantity;
      const afterOrder = before - spec.quantity;
      if (afterOrder < 0) throw new Error(`Tồn kho không đủ cho đơn DEMO ${spec.key}`);
      await tx.productVariant.update({
        where: { id: variant.id },
        data: { stockQuantity: afterOrder },
      });
      await tx.inventoryAdjustment.create({
        data: {
          variantId: variant.id,
          orderId: order.id,
          sourceType: 'ORDER_CREATED',
          quantityBefore: before,
          quantityAfter: afterOrder,
        },
      });

      if (spec.status === 'REJECTED' || spec.status === 'CANCELLED') {
        await tx.productVariant.update({
          where: { id: variant.id },
          data: { stockQuantity: { increment: spec.quantity } },
        });
        await tx.inventoryAdjustment.create({
          data: {
            variantId: variant.id,
            orderId: order.id,
            sourceType: spec.status === 'REJECTED' ? 'ORDER_REJECTED' : 'ORDER_CANCELLED',
            quantityBefore: afterOrder,
            quantityAfter: before,
          },
        });
      }

      if (spec.status === 'DELIVERED') {
        await tx.cODPayment.create({
          data: {
            orderId: order.id,
            amount: totalAmount,
            confirmedByAdminId: admin.id,
            paidAt: createdAt,
          },
        });
      }
      createdOrders += 1;
    }

    const deliveredRecent = orderSpecs.find((item) => item.key === 'delivered-recent');
    const deliveredHistory = orderSpecs.find((item) => item.key === 'delivered-history');
    const recentRevenue = BigInt(products[0].price) * BigInt(deliveredRecent.quantity) + SHIPPING_FEE;
    const historyRevenue = BigInt(products[0].price) * BigInt(deliveredHistory.quantity) + SHIPPING_FEE;
    const statisticRows = [
      {
        statisticDate: dayOffset(-1),
        metricType: 'DAILY_REVENUE',
        dimensionType: 'ALL',
        dimensionKey: 'ALL',
        dimensionLabelSnapshot: 'Tổng doanh thu',
        metricValue: recentRevenue,
      },
      {
        statisticDate: dayOffset(-65),
        metricType: 'DAILY_REVENUE',
        dimensionType: 'ALL',
        dimensionKey: 'ALL',
        dimensionLabelSnapshot: 'Tổng doanh thu',
        metricValue: historyRevenue,
      },
      {
        statisticDate: dayOffset(-1),
        metricType: 'DAILY_ORDER_COUNT',
        dimensionType: 'ALL',
        dimensionKey: 'ALL',
        dimensionLabelSnapshot: 'Tổng đơn hàng',
        metricValue: 1n,
      },
      {
        statisticDate: dayOffset(-1),
        metricType: 'DAILY_PRODUCT_SALES',
        dimensionType: 'PRODUCT',
        dimensionKey: products[0].id,
        dimensionLabelSnapshot: products[0].name,
        metricValue: BigInt(deliveredRecent.quantity),
      },
      {
        statisticDate: dayOffset(-65),
        metricType: 'DAILY_PRODUCT_SALES',
        dimensionType: 'PRODUCT',
        dimensionKey: products[0].id,
        dimensionLabelSnapshot: products[0].name,
        metricValue: BigInt(deliveredHistory.quantity),
      },
    ];
    for (const row of statisticRows) {
      const existing = await tx.businessStatistic.findUnique({
        where: {
          statisticDate_metricType_dimensionType_dimensionKey: {
            statisticDate: row.statisticDate,
            metricType: row.metricType,
            dimensionType: row.dimensionType,
            dimensionKey: row.dimensionKey,
          },
        },
        select: { id: true },
      });
      // Never overwrite real dashboard statistics with sample values.
      if (!existing) {
        await tx.businessStatistic.create({ data: row });
      }
    }

    return {
      categories: categories.length,
      teams: teams.length,
      seasons: seasons.length,
      products: products.length,
      customers: customers.length,
      ordersCreated: createdOrders,
      ordersTotal: orderSpecs.length,
      statisticRows: statisticRows.length,
    };
  }, { maxWait: 10000, timeout: 30000 });

  console.log('Đã tạo/cập nhật dữ liệu DEMO trong Development DB:', result);
}

main()
  .catch((error) => {
    console.error('Không thể tạo dữ liệu DEMO:', error?.stack ?? error?.message ?? 'Unknown error');
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
