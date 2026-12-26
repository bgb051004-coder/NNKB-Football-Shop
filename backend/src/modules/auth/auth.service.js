import bcrypt from 'bcrypt';
import prisma from '../../config/prisma.js';
import { withAdminLoginLock } from '../../config/session.js';
import { AppError } from '../../utils/app-error.js';
import {
  revokeAdminSessions,
  revokeOtherAccountSessions,
  revokeOtherAdminSessions,
} from './session-revocation.service.js';
import { recordAdminLoginAttempt } from '../notifications/security-events.service.js';
import { randomBytes } from 'node:crypto';

const BCRYPT_ROUNDS = 12;

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((error) => {
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    });
  });
}

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    });
  });
}

async function establishAccountSession(req, accountId) {
  await regenerateSession(req);

  req.session.accountId = accountId;
  req.session.csrfToken = randomBytes(32).toString('base64url');

  await saveSession(req);
}

function publicAccount(account, includePhone = false) {
  const result = {
    id: account.id,
    fullName: account.fullName,
    email: account.email,
    role: account.role,
  };

  if (includePhone) {
    result.phone = account.phone;
  }

  return result;
}

export async function registerAndAuthenticate(input, req) {
  const existingAccount = await prisma.account.findFirst({
    where: {
      email: {
        equals: input.email,
        mode: 'insensitive',
      },
    },
    select: { id: true },
  });

  if (existingAccount) {
    throw new AppError(409, 'EMAIL_ALREADY_EXISTS', 'Email is already registered.');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  let account;

  try {
    account = await prisma.account.create({
      data: {
        fullName: input.fullName,
        email: input.email,
        passwordHash,
        phone: input.phone,
        role: 'CUSTOMER',
        status: 'ACTIVE',
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
      },
    });
  } catch (error) {
    if (error.code === 'P2002') {
      throw new AppError(409, 'EMAIL_ALREADY_EXISTS', 'Email is already registered.');
    }

    throw error;
  }

  await establishAccountSession(req, account.id);
  return publicAccount(account, true);
}

export async function loginAndAuthenticate(input, req) {
  const account = await prisma.account.findFirst({
    where: {
      email: {
        equals: input.email,
        mode: 'insensitive',
      },
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      passwordHash: true,
      role: true,
      status: true,
    },
  });

  if (!account || !(await bcrypt.compare(input.password, account.passwordHash))) {
    if (account?.role === 'ADMIN') {
      await recordAdminLoginAttempt({
        account,
        success: false,
        request: req,
      });
    }
    throw new AppError(
      401,
      'INVALID_CREDENTIALS',
      'Email or password is incorrect.'
    );
  }

  if (account.status === 'LOCKED') {
    if (account.role === 'ADMIN') {
      await recordAdminLoginAttempt({
        account,
        success: false,
        request: req,
      });
    }
    throw new AppError(403, 'ACCOUNT_LOCKED', 'This account is locked.');
  }

  if (account.role === 'ADMIN') {
    await withAdminLoginLock(async () => {
      await revokeAdminSessions();
      await establishAccountSession(req, account.id);
      await revokeOtherAdminSessions(account.id, req.sessionID);
    });
    await recordAdminLoginAttempt({
      account,
      success: true,
      request: req,
    });
  } else {
    await establishAccountSession(req, account.id);
  }

  return publicAccount(account);
}

export async function changeAccountPassword(accountId, input, currentSessionId) {
  const account = await prisma.account.findUnique({
    where: { id: accountId },
    select: { passwordHash: true },
  });

  if (!account || !(await bcrypt.compare(input.currentPassword, account.passwordHash))) {
    throw new AppError(
      401,
      'CURRENT_PASSWORD_INVALID',
      'Current password is incorrect.'
    );
  }

  if (await bcrypt.compare(input.newPassword, account.passwordHash)) {
    throw new AppError(
      422,
      'PASSWORD_UNCHANGED',
      'New password must differ from the current password.'
    );
  }

  const passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS);

  await revokeOtherAccountSessions(accountId, currentSessionId);
  await prisma.account.update({
    where: { id: accountId },
    data: { passwordHash },
  });
}
