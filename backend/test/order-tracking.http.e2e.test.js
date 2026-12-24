import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { orderTrackingRateLimit } from '../src/middlewares/order-tracking-rate-limit.middleware.js';
import { startHttpE2E } from './support/http-e2e.js';

const e2e = await startHttpE2E('order-tracking');
after(() => e2e.close());

const track = (orderCode, phone) => e2e.request(
  null,
  `/api/v1/orders/track?${new URLSearchParams({ orderCode, phone })}`
);

test('order tracking works without signing in and never confirms which value was wrong', async () => {
  orderTrackingRateLimit.resetKey('127.0.0.1');
  const customer = await e2e.createAccount();
  const product = await e2e.createProduct({ name: `Track shirt ${e2e.suffix}`, ...(await e2e.createCatalog('Track')) });
  const order = await e2e.createOrder(customer.id, [product]);

  const found = await track(order.orderCode.toLowerCase(), '+84 912.345.678');
  assert.equal(found.status, 200, JSON.stringify(found.body));
  assert.equal(found.headers.get('cache-control'), 'no-store');
  const data = found.body.data.order;
  assert.deepEqual(Object.keys(data).sort(), [
    'createdAt', 'discountAmount', 'orderCode', 'orderItems', 'paymentMethod', 'paymentStatus',
    'recipientPhoneMasked', 'shippingFee', 'status', 'statusHistories', 'subtotal', 'totalAmount',
  ]);
  assert.equal(data.orderCode, order.orderCode);
  assert.equal(data.totalAmount, '150000');
  assert.equal(data.recipientPhoneMasked, '091****678');
  assert.equal(data.orderItems[0].productNameSnapshot, product.name);
  assert.deepEqual(Object.keys(data.statusHistories[0]).sort(), ['createdAt', 'newStatus', 'oldStatus']);
  assert.doesNotMatch(JSON.stringify(found.body), /Secret|Private|0912345678|Test recipient/);

  const wrongPhone = await track(order.orderCode, '0912345679');
  const wrongCode = await track('DH-DOES-NOT-EXIST', '0912345678');
  assert.equal(wrongPhone.status, 404);
  assert.equal(wrongCode.status, 404);
  assert.deepEqual(wrongPhone.body, wrongCode.body);

  assert.equal((await track(order.orderCode, '123')).status, 400);
  // The route below it still requires a signed-in Customer.
  assert.equal((await e2e.request(null, '/api/v1/orders')).status, 401);
});

test('order tracking is limited per IP', async () => {
  orderTrackingRateLimit.resetKey('127.0.0.1');
  for (let attempt = 0; attempt < 10; attempt += 1) {
    assert.equal((await track('DH-DOES-NOT-EXIST', '0912345678')).status, 404);
  }
  const limited = await track('DH-DOES-NOT-EXIST', '0912345678');
  assert.equal(limited.status, 429);
  assert.equal(limited.body.error.code, 'RATE_LIMIT_EXCEEDED');
  orderTrackingRateLimit.resetKey('127.0.0.1');
});
