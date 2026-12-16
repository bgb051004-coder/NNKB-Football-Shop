import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';

function profileResponse(account) {
  if (!account) {
    throw new AppError(404, 'ACCOUNT_NOT_FOUND', 'Admin account was not found.');
  }

  return {
    id: account.id,
    fullName: account.fullName,
    email: account.email,
    role: account.role,
  };
}

export async function getAdminProfile(accountId) {
  const account = await prisma.account.findFirst({
    where: {
      id: accountId,
      role: 'ADMIN',
      status: 'ACTIVE',
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
    },
  });

  return profileResponse(account);
}

export async function updateAdminProfile(accountId, fullName) {
  return prisma.$transaction(async (transaction) => {
    const currentAccount = await transaction.account.findFirst({
      where: {
        id: accountId,
        role: 'ADMIN',
        status: 'ACTIVE',
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
      },
    });

    if (!currentAccount) {
      throw new AppError(404, 'ACCOUNT_NOT_FOUND', 'Admin account was not found.');
    }

    if (currentAccount.fullName === fullName) {
      return profileResponse(currentAccount);
    }

    const updatedAccount = await transaction.account.update({
      where: { id: accountId },
      data: { fullName },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
      },
    });

    await transaction.auditLog.create({
      data: {
        actorAccountId: accountId,
        actorNameSnapshot: currentAccount.fullName,
        action: 'ADMIN_PROFILE_UPDATED',
        entityType: 'ACCOUNT',
        entityId: accountId,
        entityLabelSnapshot: currentAccount.email.slice(0, 200),
        result: 'SUCCESS',
        oldData: { fullName: currentAccount.fullName },
        newData: { fullName: updatedAccount.fullName },
      },
    });

    return profileResponse(updatedAccount);
  });
}
