import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createCustomerAddressSchema,
  customerAddressParamsSchema,
  deleteCustomerAccountSchema,
  updateCustomerAddressSchema,
  updateCustomerProfileSchema,
} from './customer.validation.js';

const address = {
  recipientName: 'Nguyen Van A',
  recipientPhone: '0912345678',
  province: 'Ha Noi',
  ward: 'Phuong X',
  detailAddress: 'So nha, ten duong',
};

test('customer profile validation accepts full name and optional phone', () => {
  assert.equal(updateCustomerProfileSchema.safeParse({ fullName: 'Nguyen Van A', phone: '0912345678' }).success, true);
  assert.equal(updateCustomerProfileSchema.safeParse({ phone: null }).success, true);
});

test('customer profile validation rejects empty, invalid phone and unknown fields', () => {
  assert.equal(updateCustomerProfileSchema.safeParse({}).success, false);
  assert.equal(updateCustomerProfileSchema.safeParse({ phone: '123' }).success, false);
  assert.equal(updateCustomerProfileSchema.safeParse({ role: 'ADMIN' }).success, false);
});

test('address validation requires complete recipient and location fields', () => {
  assert.equal(createCustomerAddressSchema.safeParse(address).success, true);
  assert.equal(createCustomerAddressSchema.safeParse({ ...address, recipientPhone: '123' }).success, false);
  assert.equal(createCustomerAddressSchema.safeParse({ ...address, district: 'x' }).success, false);
});

test('address patch accepts partial updates but rejects empty payload', () => {
  assert.equal(updateCustomerAddressSchema.safeParse({ ward: 'Ward Y' }).success, true);
  assert.equal(updateCustomerAddressSchema.safeParse({}).success, false);
  assert.equal(updateCustomerAddressSchema.safeParse({ isDefault: 'true' }).success, false);
});

test('address route params require UUID', () => {
  assert.equal(customerAddressParamsSchema.safeParse({ addressId: '00000000-0000-4000-8000-000000000001' }).success, true);
  assert.equal(customerAddressParamsSchema.safeParse({ addressId: 'bad' }).success, false);
});

test('customer account deletion requires only a non-empty current password', () => {
  assert.equal(deleteCustomerAccountSchema.safeParse({ currentPassword: 'Current123' }).success, true);
  assert.equal(deleteCustomerAccountSchema.safeParse({ currentPassword: '' }).success, false);
  assert.equal(deleteCustomerAccountSchema.safeParse({}).success, false);
  assert.equal(deleteCustomerAccountSchema.safeParse({ currentPassword: 'x', force: true }).success, false);
});
