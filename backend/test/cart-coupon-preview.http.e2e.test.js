import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { startHttpE2E } from './support/http-e2e.js';

const e2e = await startHttpE2E('coupon-preview');
after(() => e2e.close());
const path = '/api/v1/cart/coupon/preview';

test('cart coupon preview explains the result without consuming a use', async () => {
  const customer = await e2e.createAccount();
  const session = await e2e.createSession(customer.id);
  const adminSession = await e2e.createSession((await e2e.createAccount('ADMIN')).id);
  const code = `PREVIEW-${e2e.suffix.slice(0, 8)}`.toUpperCase();
  const coupon = await e2e.createCoupon({ code, usageLimit: 1 });
  const minimum = await e2e.createCoupon({ code: `${code}-MIN`, minOrderAmount: 999999999n });
  const preview = (body, options) => e2e.request(session, path, { method: 'POST', body, ...options });

  const guest = await e2e.request(null, path, { method: 'POST', body: { code } });
  assert.equal(guest.status, 401);
  assert.equal(guest.body.error.code, 'LOGIN_REQUIRED');
  assert.match(guest.body.error.message, /đăng nhập để dùng mã/);
  assert.equal((await e2e.request(adminSession, path, { method: 'POST', body: { code } })).status, 403);
  assert.equal((await preview({ code }, { csrf: false })).status, 403);
  assert.equal((await preview({ code: ' ' })).status, 422);

  const empty = await preview({ code });
  assert.equal(empty.status, 200, JSON.stringify(empty.body));
  assert.equal(empty.body.data.reasonCode, 'CART_EMPTY');

  const product = await e2e.createProduct({ name: `Preview ${e2e.suffix}`, ...(await e2e.createCatalog('Preview')) });
  await e2e.prisma.cart.create({
    data: { customerId: customer.id, items: { create: { variantId: product.variantId, quantity: 2 } } },
  });

  const valid = await preview({ code: code.toLowerCase() });
  assert.deepEqual(valid.body.data, {
    valid: true, reasonCode: null, message: 'Mã giảm giá hợp lệ.', code,
    discountAmount: '24000', subtotal: '240000',
  });
  await preview({ code });
  assert.equal((await e2e.prisma.coupon.findUnique({ where: { id: coupon.id } })).usedCount, 0);

  const tooSmall = await preview({ code: minimum.code });
  assert.equal(tooSmall.status, 200);
  assert.equal(tooSmall.body.data.valid, false);
  assert.equal(tooSmall.body.data.reasonCode, 'MIN_ORDER_AMOUNT_NOT_MET');
  assert.equal((await preview({ code: 'KHONG-CO-MA-NAY' })).body.data.reasonCode, 'COUPON_NOT_FOUND');
});
