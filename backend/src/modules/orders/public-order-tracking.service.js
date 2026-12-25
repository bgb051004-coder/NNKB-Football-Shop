import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';
import { maskPhone, normalizePhone } from '../../utils/phone.js';

export async function trackOrder({ orderCode, phone }) {
  const order = await prisma.order.findUnique({
    where: { orderCode },
    select: {
      orderCode: true,
      status: true,
      paymentMethod: true,
      paymentStatus: true,
      subtotal: true,
      discountAmount: true,
      shippingFee: true,
      totalAmount: true,
      createdAt: true,
      recipientPhoneSnapshot: true,
      orderItems: {
        select: {
          productCodeSnapshot: true,
          productNameSnapshot: true,
          shirtTypeSnapshot: true,
          sizeSnapshot: true,
          unitPrice: true,
          quantity: true,
          lineTotal: true,
        },
        orderBy: { id: 'asc' },
      },
      // Reasons are free text that may hold personal details, and staff names
      // are internal, so neither is exposed without signing in.
      statusHistories: {
        select: { oldStatus: true, newStatus: true, createdAt: true },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      },
    },
  });

  // A wrong code and a wrong phone must be indistinguishable to the caller.
  if (!order || normalizePhone(order.recipientPhoneSnapshot) !== phone) {
    throw new AppError(
      404,
      'ORDER_NOT_FOUND',
      'No order matches this order code and phone number.'
    );
  }

  const { recipientPhoneSnapshot, ...publicOrder } = order;
  return {
    ...publicOrder,
    recipientPhoneMasked: maskPhone(recipientPhoneSnapshot),
    subtotal: order.subtotal.toString(),
    discountAmount: order.discountAmount.toString(),
    shippingFee: order.shippingFee.toString(),
    totalAmount: order.totalAmount.toString(),
    orderItems: order.orderItems.map((item) => ({
      ...item,
      lineTotal: item.lineTotal.toString(),
    })),
  };
}
