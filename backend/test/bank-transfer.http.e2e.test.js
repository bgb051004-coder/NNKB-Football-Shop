import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { bankTransferExpiryJob } from '../src/modules/orders/bank-transfer-expiry.job.js';
import { startHttpE2E } from './support/http-e2e.js';

const e2e = await startHttpE2E('bank-transfer');
after(() => e2e.close());

// Sample account from the NAPAS documentation, never a real shop account.
const bank = { BANK_BIN: '970403', BANK_ACCOUNT_NUMBER: '0011012345678', BANK_ACCOUNT_NAME: 'Cửa hàng Đá Bóng' };
const useBank = (enabled) => {
  for (const [key, value] of Object.entries(bank)) {
    if (enabled) process.env[key] = value;
    else delete process.env[key];
  }
};

test('bank transfer orders are paid by Admin confirmation or cancelled after 30 minutes', async () => {
  await e2e.ensureShippingFee();
  const customer = await e2e.createAccount();
  const session = await e2e.createSession(customer.id);
  const adminSession = await e2e.createSession((await e2e.createAccount('ADMIN')).id);
  const address = await e2e.createAddress(customer.id);
  const product = await e2e.createProduct({ name: `Transfer ${e2e.suffix}`, stock: 50, ...(await e2e.createCatalog('Transfer')) });
  const coupon = await e2e.createCoupon({ code: `BANK-${e2e.suffix.slice(0, 8)}`.toUpperCase() });
  const place = (extra) => e2e.checkout(session, { addressId: address.id, product, ...extra });
  const admin = (id, action) => e2e.request(adminSession, `/api/v1/admin/orders/${id}/${action}`, { method: 'POST' });
  const cancel = (id) => e2e.request(session, `/api/v1/orders/${id}/cancel`, { method: 'POST', body: { reason: 'Changed my mind.' } });
  const stock = async () => (await e2e.prisma.productVariant.findUnique({ where: { id: product.variantId } })).stockQuantity;

  // Without a configured account the method is neither offered nor accepted.
  useBank(false);
  assert.deepEqual((await e2e.request(null, '/api/v1/checkout/config')).body.data.paymentMethods, ['COD']);
  const unavailable = await place({ paymentMethod: 'BANK_TRANSFER' });
  assert.equal(unavailable.status, 422);
  assert.equal(unavailable.body.error.code, 'BANK_TRANSFER_UNAVAILABLE');

  useBank(true);
  assert.deepEqual((await e2e.request(null, '/api/v1/checkout/config')).body.data.paymentMethods, ['COD', 'BANK_TRANSFER']);
  assert.equal((await place({ paymentMethod: 'MOMO' })).status, 422);

  // COD stays the default and keeps its old response and rules.
  const cod = await place();
  assert.equal(cod.status, 201, JSON.stringify(cod.body));
  assert.equal(cod.body.data.order.paymentMethod, 'COD');
  assert.equal('bankTransfer' in cod.body.data.order, false);
  assert.equal((await admin(cod.body.data.order.id, 'confirm-payment')).body.error.code, 'COD_PAYMENT_NOT_ELIGIBLE');
  await assert.rejects(e2e.prisma.order.update({ where: { id: cod.body.data.order.id }, data: { paymentStatus: 'PAID' } }));
  assert.equal((await admin(cod.body.data.order.id, 'confirm')).status, 200);

  const placed = await place({ paymentMethod: 'BANK_TRANSFER' });
  assert.equal(placed.status, 201, JSON.stringify(placed.body));
  const order = placed.body.data.order;
  assert.equal(order.paymentStatus, 'UNPAID');
  assert.equal(order.bankTransfer.amount, order.totalAmount);
  assert.equal(order.bankTransfer.content, order.orderCode.replace('-', ''));
  assert.match(order.bankTransfer.content, /^[A-Z0-9]+$/);
  assert.ok(order.bankTransfer.qrPayload.includes(bank.BANK_ACCOUNT_NUMBER));
  assert.equal(Date.parse(order.bankTransfer.expiresAt) - Date.parse(order.createdAt), 30 * 60 * 1000);
  const detail = () => e2e.request(session, `/api/v1/orders/${order.id}`);
  assert.equal((await detail()).body.data.order.bankTransfer.qrPayload, order.bankTransfer.qrPayload);

  // Admin must confirm the money first, and only once.
  assert.equal((await admin(order.id, 'confirm')).body.error.code, 'ORDER_PAYMENT_REQUIRED');
  assert.equal((await e2e.request(session, `/api/v1/admin/orders/${order.id}/confirm-payment`, { method: 'POST' })).status, 403);
  const confirmations = await Promise.all([admin(order.id, 'confirm-payment'), admin(order.id, 'confirm-payment')]);
  assert.deepEqual(confirmations.map((result) => result.status).sort(), [200, 409]);

  const paid = (await detail()).body.data.order;
  assert.equal(paid.paymentStatus, 'PAID');
  assert.equal(paid.status, 'PENDING_CONFIRMATION');
  assert.equal(paid.canCancel, false);
  assert.equal('bankTransfer' in paid, false);
  assert.equal(await e2e.prisma.orderStatusHistory.count({ where: { orderId: order.id, reason: 'Đã nhận được chuyển khoản.' } }), 1);
  assert.equal(await e2e.prisma.auditLog.count({ where: { entityId: order.id, action: 'ADMIN_BANK_TRANSFER_CONFIRMED' } }), 1);
  assert.equal((await cancel(order.id)).body.error.code, 'ORDER_ALREADY_PAID');
  assert.equal((await admin(order.id, 'confirm')).status, 200);

  // An unpaid transfer can still be cancelled by the Customer.
  const unpaid = (await place({ paymentMethod: 'BANK_TRANSFER' })).body.data.order;
  assert.equal((await cancel(unpaid.id)).status, 200);

  // The job cancels only the overdue unpaid transfer and restores stock and coupon.
  const stockBefore = await stock();
  const overdue = (await place({ paymentMethod: 'BANK_TRANSFER', coupon: { code: coupon.code }, quantity: 2 })).body.data.order;
  const fresh = (await place({ paymentMethod: 'BANK_TRANSFER' })).body.data.order;
  const oldCod = (await place()).body.data.order;
  assert.equal((await e2e.prisma.coupon.findUnique({ where: { id: coupon.id } })).usedCount, 1);
  await e2e.prisma.order.updateMany({
    where: { id: { in: [overdue.id, order.id, oldCod.id] } },
    data: { createdAt: new Date(Date.now() - 31 * 60 * 1000) },
  });

  const statusOf = async (id) => (await e2e.prisma.order.findUnique({ where: { id } })).status;
  // A running development server owns the same job, so either one may do the work.
  for (let attempt = 0; attempt < 20 && await statusOf(overdue.id) !== 'CANCELLED'; attempt += 1) {
    await Promise.all([bankTransferExpiryJob.runNow(), bankTransferExpiryJob.runNow()]);
  }
  assert.equal(await statusOf(overdue.id), 'CANCELLED');
  assert.equal(await statusOf(fresh.id), 'PENDING_CONFIRMATION');
  assert.equal(await statusOf(oldCod.id), 'PENDING_CONFIRMATION');
  assert.equal(await statusOf(order.id), 'CONFIRMED');
  assert.equal(await stock(), stockBefore - 2);
  assert.equal((await e2e.prisma.coupon.findUnique({ where: { id: coupon.id } })).usedCount, 0);
  assert.equal(await e2e.prisma.inventoryAdjustment.count({ where: { orderId: overdue.id, sourceType: 'ORDER_CANCELLED' } }), 1);
  assert.equal(await e2e.prisma.orderStatusHistory.count({ where: { orderId: overdue.id, newStatus: 'CANCELLED' } }), 1);
  assert.equal((await admin(overdue.id, 'confirm-payment')).body.error.code, 'BANK_TRANSFER_NOT_ELIGIBLE');
});
