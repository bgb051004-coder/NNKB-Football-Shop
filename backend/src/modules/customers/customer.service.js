import bcrypt from 'bcrypt';
import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';

const activeOrderStatuses = ['PENDING_CONFIRMATION', 'CONFIRMED', 'SHIPPING'];

export async function getCustomerProfile(customerId) {
  const account = await prisma.account.findUnique({
    where: { id: customerId },
    select: { id: true, fullName: true, email: true, phone: true, createdAt: true },
  });
  if (!account) throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer was not found.');
  return account;
}

export async function updateCustomerProfile(customerId, input) {
  const account = await prisma.account.update({
    where: { id: customerId },
    data: input,
    select: { id: true, fullName: true, email: true, phone: true, createdAt: true },
  });
  return account;
}

export async function listCustomerAddresses(customerId) {
  return prisma.address.findMany({
    where: { customerId },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    select: {
      id: true, recipientName: true, recipientPhone: true, province: true,
      ward: true, detailAddress: true, isDefault: true, createdAt: true, updatedAt: true,
    },
  });
}

export async function createCustomerAddress(customerId, input) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM accounts WHERE id = ${customerId}::uuid FOR UPDATE`;
    const [count, currentDefault] = await Promise.all([
      tx.address.count({ where: { customerId } }),
      tx.address.findFirst({ where: { customerId, isDefault: true }, select: { id: true } }),
    ]);
    if (count >= 5) {
      throw new AppError(409, 'ADDRESS_LIMIT_REACHED', 'A customer may have at most five addresses.');
    }
    const isDefault = count === 0 || input.isDefault === true;
    if (isDefault && currentDefault) {
      await tx.address.update({ where: { id: currentDefault.id }, data: { isDefault: false } });
    }
    return tx.address.create({
      data: {
        ...input,
        isDefault,
        customer: { connect: { id: customerId } },
      },
      select: {
        id: true, recipientName: true, recipientPhone: true, province: true,
        ward: true, detailAddress: true, isDefault: true, createdAt: true, updatedAt: true,
      },
    });
  });
}

export async function updateCustomerAddress(customerId, addressId, input) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM accounts WHERE id = ${customerId}::uuid FOR UPDATE`;
    const existing = await tx.address.findFirst({
      where: { id: addressId, customerId },
      select: { id: true },
    });
    if (!existing) throw new AppError(404, 'ADDRESS_NOT_FOUND', 'Address was not found.');
    if (input.isDefault === true) {
      await tx.address.updateMany({ where: { customerId, isDefault: true }, data: { isDefault: false } });
    }
    return tx.address.update({
      where: { id: addressId },
      data: input,
      select: {
        id: true, recipientName: true, recipientPhone: true, province: true,
        ward: true, detailAddress: true, isDefault: true, createdAt: true, updatedAt: true,
      },
    });
  });
}

export async function deleteCustomerAddress(customerId, addressId) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM accounts WHERE id = ${customerId}::uuid FOR UPDATE`;
    const address = await tx.address.findFirst({
      where: { id: addressId, customerId },
      select: { id: true, isDefault: true },
    });
    if (!address) throw new AppError(404, 'ADDRESS_NOT_FOUND', 'Address was not found.');

    const activeOrder = await tx.order.findFirst({
      where: { sourceAddressId: addressId, status: { in: activeOrderStatuses } },
      select: { id: true },
    });
    if (activeOrder) {
      throw new AppError(409, 'ADDRESS_IN_USE', 'Address is referenced by an active order.');
    }

    await tx.address.delete({ where: { id: addressId } });
    if (address.isDefault) {
      const nextAddress = await tx.address.findFirst({
        where: { customerId },
        orderBy: { createdAt: 'asc' },
        select: { id: true },
      });
      if (nextAddress) {
        await tx.address.update({ where: { id: nextAddress.id }, data: { isDefault: true } });
      }
    }
  });
}


export async function deleteCustomerAccount(customerId, currentPassword) {
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM accounts WHERE id = ${customerId}::uuid FOR UPDATE`;

    const account = await tx.account.findUnique({
      where: { id: customerId },
      select: { id: true, passwordHash: true, role: true },
    });
    if (!account || account.role !== 'CUSTOMER') {
      throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer was not found.');
    }

    if (!(await bcrypt.compare(currentPassword, account.passwordHash))) {
      throw new AppError(401, 'CURRENT_PASSWORD_INVALID', 'Current password is incorrect.');
    }

    const activeOrder = await tx.order.findFirst({
      where: { customerId, status: { in: activeOrderStatuses } },
      select: { id: true, orderCode: true },
    });
    if (activeOrder) {
      throw new AppError(
        409,
        'CUSTOMER_HAS_ACTIVE_ORDERS',
        'Account cannot be deleted while active orders exist.'
      );
    }

    // Revoke every Customer session in the same transaction as account deletion.
    await tx.$executeRaw`
      DELETE FROM public.user_sessions
      WHERE sess->>'accountId' = ${customerId}
    `;

    await tx.account.delete({ where: { id: customerId } });
  });
}
