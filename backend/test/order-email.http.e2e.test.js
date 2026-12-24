import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { buildOrderConfirmationEmail, startOrderConfirmationEmails } from '../src/modules/orders/order-confirmation-email.js';
import { startHttpE2E } from './support/http-e2e.js';

const e2e = await startHttpE2E('order-email');
after(() => e2e.close());

async function waitUntil(check) {
  for (let attempt = 0; attempt < 100 && !check(); attempt += 1) {
    await new Promise((resolve) => { setTimeout(resolve, 20); });
  }
  assert.ok(check(), 'Timed out.');
}

test('order email escapes product names', () => {
  const email = buildOrderConfirmationEmail({
    orderCode: 'DH-000001', subtotal: 100000n, discountAmount: 0n, shippingFee: 0n, totalAmount: 100000n,
    orderItems: [{ productNameSnapshot: '<script>x</script>', sizeSnapshot: 'M', quantity: 1, lineTotal: 100000n }],
  });
  assert.doesNotMatch(email.html, /<script>/);
});

test('checkout sends one confirmation email and does not depend on the mail server', async () => {
  await e2e.ensureShippingFee();
  const customer = await e2e.createAccount();
  const session = await e2e.createSession(customer.id);
  const address = await e2e.createAddress(customer.id);
  const product = await e2e.createProduct({ name: `Áo email ${e2e.suffix}`, stock: 50, ...(await e2e.createCatalog('Email')) });
  const coupon = await e2e.createCoupon({ code: `MAIL-${e2e.suffix.slice(0, 8)}`.toUpperCase() });
  const { email: customerEmail } = await e2e.prisma.account.findUnique({ where: { id: customer.id }, select: { email: true } });

  const sent = [];
  let stop = startOrderConfirmationEmails({ mailer: { send: async (message) => { sent.push(message); } } });
  const placed = await e2e.checkout(session, { addressId: address.id, product, quantity: 2, coupon: { code: coupon.code } });
  assert.equal(placed.status, 201, JSON.stringify(placed.body));
  await waitUntil(() => sent.length > 0);
  stop();
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, customerEmail);
  const { orderCode, shippingFee, totalAmount } = placed.body.data.order;
  assert.match(sent[0].subject, new RegExp(orderCode));
  const money = (value) => new Intl.NumberFormat('vi-VN').format(BigInt(value));
  for (const expected of [orderCode, product.name, 'size M', 'x 2', money(240000), `-${money(24000)}`, money(shippingFee), money(totalAmount)]) {
    assert.ok(sent[0].text.includes(expected), `text: ${expected}`);
    assert.ok(sent[0].html.includes(expected), `html: ${expected}`);
  }
  assert.doesNotMatch(sent[0].text + sent[0].html, /Secret|0912345678|password|token/i);

  // A mail server that never answers or fails must not affect checkout.
  const errors = [];
  let attempts = 0;
  stop = startOrderConfirmationEmails({
    mailer: { send: () => { attempts += 1; return attempts === 1 ? new Promise(() => {}) : Promise.reject(new Error('smtp down')); } },
    logger: { error: (...args) => errors.push(args) },
  });
  assert.equal((await e2e.checkout(session, { addressId: address.id, product })).status, 201);
  assert.equal((await e2e.checkout(session, { addressId: address.id, product })).status, 201);
  await waitUntil(() => errors.length > 0);
  stop();
  assert.doesNotMatch(JSON.stringify(errors), new RegExp(customerEmail));
});
