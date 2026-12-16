import prisma from '../config/prisma.js';
import { revokeAccountSessions } from '../modules/auth/session-revocation.service.js';
import { AppError } from '../utils/app-error.js';

function destroySession(req) {
  if (!req.session) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    req.session.destroy((error) => {
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    });
  });
}

function clearSessionCookie(res) {
  res.clearCookie('nnkb.sid', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });
}

export async function authenticate(req, res, next) {
  const accountId = req.session?.accountId;

  if (typeof accountId !== 'string') {
    return next(new AppError(
      401,
      'UNAUTHENTICATED',
      'Authentication is required.'
    ));
  }

  const account = await prisma.account.findUnique({
    where: { id: accountId },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      role: true,
      status: true,
    },
  });

  if (!account || account.status !== 'ACTIVE') {
    if (account?.status === 'LOCKED') {
      await revokeAccountSessions(account.id);
    }

    await destroySession(req);
    clearSessionCookie(res);

    return next(new AppError(
      401,
      'UNAUTHENTICATED',
      'Authentication is required.'
    ));
  }

  req.account = account;
  return next();
}
