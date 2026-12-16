import { z } from 'zod';

const passwordSchema = z.string()
  .min(8, 'Password must be at least 8 characters.')
  .regex(/[A-Za-z]/, 'Password must contain a letter.')
  .regex(/[0-9]/, 'Password must contain a number.');

export const registerSchema = z.object({
  fullName: z.string()
    .trim()
    .min(1, 'Full name is required.')
    .max(100, 'Full name must not exceed 100 characters.'),
  email: z.string()
    .trim()
    .toLowerCase()
    .max(254, 'Email must not exceed 254 characters.')
    .email('Email must be valid.'),
  password: passwordSchema,
  phone: z.string()
    .trim()
    .regex(/^0\d{9}$/, 'Phone must contain 10 digits and start with 0.')
    .optional(),
}).strict();

export const loginSchema = z.object({
  email: z.string()
    .trim()
    .toLowerCase()
    .max(254, 'Email must not exceed 254 characters.')
    .email('Email must be valid.'),
  password: z.string().min(1, 'Password is required.'),
}).strict();

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: passwordSchema,
  confirmNewPassword: z.string().min(1, 'Password confirmation is required.'),
}).strict().refine(
  (value) => value.newPassword === value.confirmNewPassword,
  {
    path: ['confirmNewPassword'],
    message: 'Password confirmation does not match.',
  }
);
