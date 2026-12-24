/** Nhãn và màu trạng thái dùng chung cho cửa hàng và admin. tone: xem ui/badge.jsx. */
export const ORDER_STATUS = {
  PENDING_CONFIRMATION: { label: 'Chờ xác nhận', tone: 'warning' },
  CONFIRMED: { label: 'Đã xác nhận', tone: 'info' },
  SHIPPING: { label: 'Đang giao', tone: 'info' },
  DELIVERED: { label: 'Đã giao', tone: 'success' },
  REJECTED: { label: 'Bị từ chối', tone: 'destructive' },
  CANCELLED: { label: 'Đã hủy', tone: 'destructive' },
};

export const PAYMENT_STATUS = {
  UNPAID: { label: 'Chưa thanh toán', tone: 'warning' },
  PAID: { label: 'Đã thanh toán', tone: 'success' },
};

export const PAYMENT_METHOD_LABELS = { COD: 'Tiền mặt khi nhận hàng (COD)', BANK_TRANSFER: 'Chuyển khoản ngân hàng' };

export const PRODUCT_STATUS = {
  ACTIVE: { label: 'Đang bán', tone: 'success' },
  INACTIVE: { label: 'Ngừng bán', tone: 'neutral' },
};

export const RECORD_STATUS = {
  ACTIVE: { label: 'Đang dùng', tone: 'success' },
  INACTIVE: { label: 'Đã tắt', tone: 'neutral' },
};
