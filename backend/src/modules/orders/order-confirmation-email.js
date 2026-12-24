import prisma from '../../config/prisma.js';
import { mailer as defaultMailer } from '../../services/mailer.service.js';
import { onNotificationCreated } from '../notifications/notification-bus.js';

const moneyFormat = new Intl.NumberFormat('vi-VN');
const money = (value) => `${moneyFormat.format(value)} ₫`;

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function buildOrderConfirmationEmail(order) {
  const items = order.orderItems.map((item) => ({
    label: `${item.productNameSnapshot} (size ${item.sizeSnapshot}) x ${item.quantity}`,
    amount: money(item.lineTotal),
  }));
  const totals = [
    { label: 'Tạm tính', amount: money(order.subtotal) },
    { label: 'Giảm giá', amount: `-${money(order.discountAmount)}` },
    { label: 'Phí vận chuyển', amount: money(order.shippingFee) },
    { label: 'Tổng thanh toán', amount: money(order.totalAmount) },
  ];
  const textLines = (rows) => rows.map((row) => `${row.label}: ${row.amount}`).join('\n');
  const htmlRows = (rows) => rows.map((row) => (
    `<tr><td style="padding:4px 16px 4px 0">${escapeHtml(row.label)}</td>`
    + `<td style="padding:4px 0;text-align:right">${escapeHtml(row.amount)}</td></tr>`
  )).join('');

  return {
    subject: `Xác nhận đơn hàng ${order.orderCode}`,
    text: `12SPORT đã nhận đơn hàng ${order.orderCode}.\n\n${textLines(items)}\n\n${textLines(totals)}\n`,
    html: `<p>12SPORT đã nhận đơn hàng <strong>${escapeHtml(order.orderCode)}</strong>.</p>`
      + `<table>${htmlRows(items)}<tr><td colspan="2"><hr></td></tr>${htmlRows(totals)}</table>`,
  };
}

function loadOrder(orderId) {
  return prisma.order.findUnique({
    where: { id: orderId },
    select: {
      orderCode: true, subtotal: true, discountAmount: true, shippingFee: true, totalAmount: true,
      customer: { select: { email: true } },
      orderItems: {
        select: { productNameSnapshot: true, sizeSnapshot: true, quantity: true, lineTotal: true },
        orderBy: { id: 'asc' },
      },
    },
  });
}

// Sends one email for each new "order created" notification of a Customer. It
// runs after checkout has finished and never reports a failure back to it.
export function startOrderConfirmationEmails({ mailer = defaultMailer, logger = console } = {}) {
  async function sendFor(orderId) {
    try {
      const order = await loadOrder(orderId);
      if (!order) return;
      await mailer.send({ to: order.customer.email, ...buildOrderConfirmationEmail(order) });
    } catch (error) {
      logger.error('Order confirmation email could not be sent.', {
        orderId,
        errorName: error?.name ?? 'Error',
        errorCode: typeof error?.code === 'string' ? error.code : 'UNKNOWN',
      });
    }
  }

  return onNotificationCreated((notification) => {
    if (notification.type !== 'ORDER_CREATED' || notification.recipientRole !== 'CUSTOMER') return;
    setImmediate(() => { void sendFor(notification.relatedEntityId); });
  });
}
