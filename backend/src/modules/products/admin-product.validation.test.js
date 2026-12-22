import assert from 'node:assert/strict';
import test from 'node:test';

import {
  adminProductIdParamsSchema,
  adminProductStatusSchema,
  adminProductStockSchema,
  adminProductVariantParamsSchema,
  adminProductBulkDeleteSchema,
} from './admin-product.validation.js';

const productId = 'c71b1d83-60f2-4c0f-a0de-46e7a1a1d1b3';
const variantId = '1968cb03-885f-4811-b508-fc93d2dc9e72';

test('admin Product and Variant params require UUIDs', () => {
  assert.equal(adminProductIdParamsSchema.safeParse({ productId }).success, true);
  assert.equal(
    adminProductVariantParamsSchema.safeParse({ productId, variantId }).success,
    true
  );
  assert.equal(
    adminProductVariantParamsSchema.safeParse({ productId, variantId: 'invalid' }).success,
    false
  );
});

test('stock validation accepts only non-negative 32-bit integers', () => {
  for (const stockQuantity of [0, 12, 2_147_483_647]) {
    assert.equal(
      adminProductStockSchema.safeParse({ stockQuantity }).success,
      true
    );
  }

  for (const stockQuantity of [-1, 1.5, 2_147_483_648, '12', null]) {
    assert.equal(
      adminProductStockSchema.safeParse({ stockQuantity }).success,
      false
    );
  }

  assert.equal(
    adminProductStockSchema.safeParse({
      stockQuantity: 12,
      adminId: productId,
    }).success,
    false
  );
});

test('status validation allows only ACTIVE or INACTIVE and rejects extra fields', () => {
  assert.equal(adminProductStatusSchema.safeParse({ status: 'ACTIVE' }).success, true);
  assert.equal(adminProductStatusSchema.safeParse({ status: 'INACTIVE' }).success, true);
  assert.equal(adminProductStatusSchema.safeParse({ status: 'PENDING' }).success, false);
  assert.equal(
    adminProductStatusSchema.safeParse({
      status: 'ACTIVE',
      role: 'ADMIN',
    }).success,
    false
  );
});


test('bulk delete validation requires unique UUID Product IDs', () => {
  assert.equal(adminProductBulkDeleteSchema.safeParse({ productIds: [productId] }).success, true);
  assert.equal(
    adminProductBulkDeleteSchema.safeParse({ productIds: [productId, variantId] }).success,
    true
  );
  for (const input of [
    { productIds: [] },
    { productIds: [productId, productId] },
    { productIds: ['invalid'] },
    { productIds: [productId], adminId: variantId },
  ]) {
    assert.equal(adminProductBulkDeleteSchema.safeParse(input).success, false);
  }
});
