import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';
import { notificationEvents } from '../notifications/notification-events.service.js';

function paginationFor(query, totalItems) {
  return {
    page: query.page,
    limit: query.limit,
    totalItems,
    totalPages: Math.ceil(totalItems / query.limit),
  };
}

const customerSelect = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  status: true,
  createdAt: true,
  updatedAt: true,
};

export async function listAdminCustomers(query) {
  const where = {
    role: 'CUSTOMER',
    ...(query.status ? { status: query.status } : {}),
    ...(query.keyword ? {
      OR: [
        { fullName: { contains: query.keyword, mode: 'insensitive' } },
        { email: { contains: query.keyword, mode: 'insensitive' } },
        { phone: { contains: query.keyword, mode: 'insensitive' } },
      ],
    } : {}),
  };

  const [totalItems, customers] = await Promise.all([
    prisma.account.count({ where }),
    prisma.account.findMany({
      where,
      select: {
        ...customerSelect,
        _count: { select: { orders: true } },
      },
      orderBy: [
        { createdAt: query.sort === 'oldest' ? 'asc' : 'desc' },
        { id: 'asc' },
      ],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ]);

  return {
    items: customers.map(({ _count, ...customer }) => ({
      ...customer,
      orderCount: _count.orders,
    })),
    pagination: paginationFor(query, totalItems),
  };
}

export async function getAdminCustomer(customerId) {
  const customer = await prisma.account.findFirst({
    where: { id: customerId, role: 'CUSTOMER' },
    select: {
      ...customerSelect,
      addresses: {
        select: {
          id: true,
          recipientName: true,
          recipientPhone: true,
          province: true,
          ward: true,
          detailAddress: true,
          isDefault: true,
          createdAt: true,
        },
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
      },
      _count: { select: { orders: true } },
    },
  });

  if (!customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer was not found.');
  }

  const [statusCounts, deliveredTotals] = await Promise.all([
    prisma.order.groupBy({
      by: ['status'],
      where: { customerId },
      _count: { _all: true },
    }),
    prisma.order.aggregate({
      where: { customerId, status: 'DELIVERED' },
      _count: { _all: true },
      _sum: { totalAmount: true },
    }),
  ]);

  const { _count, ...profile } = customer;
  return {
    ...profile,
    orderCount: _count.orders,
    orderCountsByStatus: Object.fromEntries(
      statusCounts.map((item) => [item.status, item._count._all])
    ),
    deliveredOrderCount: deliveredTotals._count._all,
    deliveredOrderTotal: (deliveredTotals._sum.totalAmount ?? 0n).toString(),
  };
}

export async function listAdminCustomerOrders(customerId, query) {
  const customer = await prisma.account.findFirst({
    where: { id: customerId, role: 'CUSTOMER' },
    select: { id: true },
  });
  if (!customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer was not found.');
  }

  const where = {
    customerId,
    ...(query.status ? { status: query.status } : {}),
    ...(query.paymentStatus ? { paymentStatus: query.paymentStatus } : {}),
  };
  const [totalItems, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      select: {
        id: true,
        orderCode: true,
        status: true,
        paymentMethod: true,
        paymentStatus: true,
        subtotal: true,
        discountAmount: true,
        shippingFee: true,
        totalAmount: true,
        couponCodeSnapshot: true,
        recipientNameSnapshot: true,
        recipientPhoneSnapshot: true,
        provinceSnapshot: true,
        wardSnapshot: true,
        detailAddressSnapshot: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { orderItems: true } },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ]);

  return {
    items: orders.map(({ _count, ...order }) => ({
      ...order,
      subtotal: order.subtotal.toString(),
      discountAmount: order.discountAmount.toString(),
      shippingFee: order.shippingFee.toString(),
      totalAmount: order.totalAmount.toString(),
      itemCount: _count.orderItems,
    })),
    pagination: paginationFor(query, totalItems),
  };
}

export async function updateAdminCustomerStatus(customerId, adminId, input) {
  const eventId = randomUUID();
  const result = await prisma.$transaction(async (tx) => {
    const lockedAccounts = await tx.$queryRaw`
      SELECT id, full_name AS "fullName", status::text AS status
      FROM accounts
      WHERE id = ${customerId}::uuid AND role = 'CUSTOMER'::account_role
      FOR UPDATE
    `;
    const customer = lockedAccounts[0];
    if (!customer) {
      throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer was not found.');
    }

    const admin = await tx.account.findFirst({
      where: { id: adminId, role: 'ADMIN', status: 'ACTIVE' },
      select: { id: true, fullName: true },
    });
    if (!admin) {
      throw new AppError(403, 'ADMIN_ACCOUNT_INVALID', 'Active Admin account is required.');
    }

    if (customer.status === input.status) {
      return {
        id: customerId,
        status: customer.status,
        changed: false,
      };
    }

    const updated = await tx.account.update({
      where: { id: customerId },
      data: { status: input.status },
      select: { id: true, status: true },
    });

    await tx.$executeRaw`
      DELETE FROM public.user_sessions
      WHERE sess->>'accountId' = ${customerId}
    `;

    return {
      ...updated,
      changed: true,
      adminNameSnapshot: admin.fullName,
      customerNameSnapshot: customer.fullName,
      oldStatus: customer.status,
    };
  }, {
    isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
  });

  if (!result.changed) {
    return { id: result.id, status: result.status, changed: false };
  }

  const action = input.status === 'LOCKED'
    ? 'ADMIN_CUSTOMER_LOCKED'
    : 'ADMIN_CUSTOMER_UNLOCKED';

  await notificationEvents.writeAuditLog({
    actorAccountId: adminId,
    actorNameSnapshot: result.adminNameSnapshot,
    action,
    entityType: 'CUSTOMER',
    entityId: customerId,
    entityLabelSnapshot: result.customerNameSnapshot,
    result: 'SUCCESS',
    reason: input.reason ?? null,
    oldData: { status: result.oldStatus },
    newData: { status: result.status },
  });

  await notificationEvents.createCustomerNotification({
    accountId: customerId,
    type: input.status === 'LOCKED' ? 'ACCOUNT_LOCKED' : 'ACCOUNT_UNLOCKED',
    title: input.status === 'LOCKED' ? 'Tài khoản đã bị khóa' : 'Tài khoản đã được mở khóa',
    content: input.status === 'LOCKED'
      ? `Tài khoản của bạn đã bị khóa. Lý do: ${input.reason}`
      : 'Tài khoản của bạn đã được mở khóa.',
    relatedEntityType: 'ACCOUNT',
    relatedEntityId: customerId,
    eventKey: `${action}:${customerId}:${eventId}`,
  });

  return { id: result.id, status: result.status, changed: true };
}
