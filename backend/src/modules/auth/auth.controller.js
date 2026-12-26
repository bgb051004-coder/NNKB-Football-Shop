import { randomBytes } from 'node:crypto';
import { AppError } from '../../utils/app-error.js';
import {
  changeAccountPassword,
  loginAndAuthenticate,
  registerAndAuthenticate,
} from './auth.service.js';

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

export async function register(req, res) {
  const account = await registerAndAuthenticate(req.validatedBody, req);

  return res.status(201).json({
    success: true,
    data: { account },
    message: 'Registration successful.',
  });
}

export async function login(req, res) {
  const account = await loginAndAuthenticate(req.validatedBody, req);

  return res.status(200).json({
    success: true,
    data: { account },
    message: 'Login successful.',
  });
}

export async function logout(req, res) {
  try {
    await destroySession(req);
  } finally {
    clearSessionCookie(res);
  }

  return res.status(204).end();
}

export async function getCurrentAccount(req, res) {
  return res.status(200).json({
    success: true,
    data: {
      account: {
        id: req.account.id,
        fullName: req.account.fullName,
        email: req.account.email,
        role: req.account.role,
      },
    },
    message: 'Account retrieved successfully.',
  });
}

export async function getCsrfToken(req, res) {
  if (typeof req.session.csrfToken !== 'string') {
    req.session.csrfToken = randomBytes(32).toString('base64url');

    await new Promise((resolve, reject) => {
      req.session.save((error) => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });
  }

  return res.status(200).json({
    success: true,
    data: { csrfToken: req.session.csrfToken },
    message: 'CSRF token generated successfully.',
  });
}

export async function updatePassword(req, res) {
  await changeAccountPassword(
    req.account.id,
    req.validatedBody,
    req.sessionID
  );

  return res.status(200).json({
    success: true,
    data: { passwordChanged: true },
    message: 'Password changed successfully.',
  });
}
