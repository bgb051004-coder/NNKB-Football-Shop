import { z } from 'zod';

const phoneSchema = z.string().trim().regex(/^0\d{9}$/, 'Phone must contain 10 digits and start with 0.');

export const updateCustomerProfileSchema = z.object({
  fullName: z.string().trim().min(1).max(100).optional(),
  phone: phoneSchema.nullable().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, {
  message: 'At least one profile field must be provided.',
});

const addressFields = {
  recipientName: z.string().trim().min(1).max(100),
  recipientPhone: phoneSchema,
  province: z.string().trim().min(1).max(100),
  ward: z.string().trim().min(1).max(100),
  detailAddress: z.string().trim().min(1).max(255),
};

export const createCustomerAddressSchema = z.object({
  ...addressFields,
  isDefault: z.boolean().optional(),
}).strict();

export const updateCustomerAddressSchema = z.object({
  recipientName: addressFields.recipientName.optional(),
  recipientPhone: addressFields.recipientPhone.optional(),
  province: addressFields.province.optional(),
  ward: addressFields.ward.optional(),
  detailAddress: addressFields.detailAddress.optional(),
  isDefault: z.boolean().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, {
  message: 'At least one address field must be provided.',
});

export const customerAddressParamsSchema = z.object({
  addressId: z.uuid(),
}).strict();

export const deleteCustomerAccountSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
}).strict();
