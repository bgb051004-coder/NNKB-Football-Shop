import assert from 'node:assert/strict';
import test from 'node:test';
import { updateAdminSettingsSchema } from './admin-settings.validation.js';

test('admin settings accepts one or both non-negative integer values', () => {
  assert.deepEqual(updateAdminSettingsSchema.parse({ shippingFee: 30000 }), {
    shippingFee: 30000,
  });
  assert.deepEqual(updateAdminSettingsSchema.parse({ lowStockThreshold: 5 }), {
    lowStockThreshold: 5,
  });
  assert.deepEqual(updateAdminSettingsSchema.parse({
    shippingFee: 30000,
    lowStockThreshold: 5,
  }), {
    shippingFee: 30000,
    lowStockThreshold: 5,
  });
});

test('admin settings rejects empty, negative, fractional, unsafe and unknown values', () => {
  for (const value of [
    {},
    { shippingFee: -1 },
    { shippingFee: 1.5 },
    { shippingFee: Number.MAX_SAFE_INTEGER + 1 },
    { lowStockThreshold: -1 },
    { lowStockThreshold: 1.2 },
    { lowStockThreshold: 2147483648 },
    { shippingFee: 1000, extra: true },
  ]) {
    assert.equal(updateAdminSettingsSchema.safeParse(value).success, false);
  }
});
