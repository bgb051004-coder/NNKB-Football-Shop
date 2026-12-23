import prisma from '../config/prisma.js';
import { revokeAccountSessions } from '../modules/auth/session-revocation.service.js';
import { AppError } from '../utils/app-error.js';
import { recordForbiddenAccessAttempt } from '../modules/notifications/security-events.service.js';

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
    const routePath = `${req.baseUrl ?? ''}${req.path ?? ''}`;
    if (routePath.startsWith('/api/v1/admin')) {
      try {
        await recordForbiddenAccessAttempt(req, null);
      } catch (error) {
        console.error('Could not record unauthenticated Admin access event.', {
          errorName: error?.name ?? 'Error',
          errorCode: typeof error?.code === 'string' ? error.code : 'UNKNOWN',
        });
      }
    }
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
