import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adminInventoryAdjustmentsQuerySchema,
  adminInventoryListQuerySchema,
} from './admin-inventory.validation.js';

const productId = 'c71b1d83-60f2-4c0f-a0de-46e7a1a1d1b3';
const variantId = '1968cb03-885f-4811-b508-fc93d2dc9e72';

test('inventory list applies pagination defaults and boolean filters', () => {
  const result = adminInventoryListQuerySchema.parse({});
  assert.equal(result.page, 1);
  assert.equal(result.limit, 10);
  assert.equal(result.lowStock, false);
  assert.equal(result.outOfStock, false);

  const filtered = adminInventoryListQuerySchema.parse({
    productId,
    productStatus: 'INACTIVE',
    variantStatus: 'ACTIVE',
    lowStock: 'true',
    outOfStock: 'false',
    size: ' XL ',
  });
  assert.equal(filtered.productId, productId);
  assert.equal(filtered.lowStock, true);
  assert.equal(filtered.size, 'XL');
});

test('inventory list rejects invalid filters and unknown parameters', () => {
  for (const query of [
    { page: 0 },
    { limit: 20 },
    { productId: 'invalid' },
    { productStatus: 'PENDING' },
    { lowStock: 'yes' },
    { unexpected: 'value' },
  ]) {
    assert.equal(adminInventoryListQuerySchema.safeParse(query).success, false);
  }
});

test('adjustment history validates filters and date range', () => {
  const result = adminInventoryAdjustmentsQuerySchema.parse({
    productId,
    variantId,
    sourceType: 'MANUAL',
    from: '2026-01-01T00:00:00.000Z',
    to: '2026-12-31T23:59:59.999Z',
  });
  assert.equal(result.productId, productId);
  assert.equal(result.variantId, variantId);
  assert.ok(result.from instanceof Date);

  assert.equal(adminInventoryAdjustmentsQuerySchema.safeParse({
    sourceType: 'UNKNOWN',
  }).success, false);
  assert.equal(adminInventoryAdjustmentsQuerySchema.safeParse({
    from: '2026-12-31T00:00:00.000Z',
    to: '2026-01-01T00:00:00.000Z',
  }).success, false);
  assert.equal(adminInventoryAdjustmentsQuerySchema.safeParse({
    extra: true,
  }).success, false);
});
