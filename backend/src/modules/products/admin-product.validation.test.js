import assert from 'node:assert/strict';
import test from 'node:test';

import {
  adminProductIdParamsSchema,
  adminProductStatusSchema,
  adminProductStockSchema,
  adminProductVariantParamsSchema,
  adminProductVariantCreateSchema,
  adminProductBulkDeleteSchema,
  adminProductCreateSchema,
  adminProductBulkCopySchema,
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


test('Product creation requires valid metadata and unique non-negative size stock', () => {
  const valid = {
    seasonId: variantId,
    categoryId: productId,
    teamId: variantId,
    shirtType: 'HOME',
    price: 250000,
    variants: [
      { size: 'M', stockQuantity: 5 },
      { size: 'L', stockQuantity: 0 },
    ],
  };
  assert.equal(adminProductCreateSchema.safeParse(valid).success, true);
  for (const invalid of [
    { ...valid, variants: [] },
    { ...valid, variants: [{ size: 'M', stockQuantity: -1 }] },
    { ...valid, variants: [{ size: 'M', stockQuantity: 1.5 }] },
    { ...valid, variants: [{ size: 'M', stockQuantity: 0 }, { size: 'm', stockQuantity: 1 }] },
    { ...valid, price: 1.5 },
    { ...valid, productCode: 'CLIENT-CODE' },
  ]) {
    assert.equal(adminProductCreateSchema.safeParse(invalid).success, false);
  }
});


test('bulk copy validation requires 1-100 unique Product UUIDs', () => {
  assert.equal(adminProductBulkCopySchema.safeParse({ productIds: [productId] }).success, true);
  assert.equal(
    adminProductBulkCopySchema.safeParse({ productIds: [productId, variantId] }).success,
    true
  );
  for (const input of [
    { productIds: [] },
    { productIds: [productId, productId] },
    { productIds: ['invalid'] },
    { productIds: [productId], adminId: variantId },
    { productIds: Array.from({ length: 101 }, () => productId) },
  ]) {
    assert.equal(adminProductBulkCopySchema.safeParse(input).success, false);
  }
});


test('variant creation normalizes size and rejects invalid or extra fields', () => {
  assert.deepEqual(adminProductVariantCreateSchema.parse({ size: ' xl ' }), { size: 'XL' });
  for (const value of [{ size: '' }, { size: 'ABCDEFGHIJK' }, { size: '3XL' }, { size: 'XS' }, { size: 'M', stockQuantity: 4 }, { size: 42 }]) assert.equal(adminProductVariantCreateSchema.safeParse(value).success, false);
});
