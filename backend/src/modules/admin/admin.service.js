import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';
import { notificationEvents } from '../notifications/notification-events.service.js';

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
  const result = await prisma.$transaction(async (transaction) => {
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
      return { profile: profileResponse(currentAccount), auditData: null };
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

    return {
      profile: profileResponse(updatedAccount),
      auditData: {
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
    };
  });

  if (result.auditData) {
    await notificationEvents.writeAuditLog(result.auditData);
  }

  return result.profile;
}
