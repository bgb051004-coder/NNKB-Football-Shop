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

export const ACCOUNT_STATUS = {
  ACTIVE: { label: 'Hoạt động', tone: 'success' },
  LOCKED: { label: 'Đã khóa', tone: 'destructive' },
};

export const AUDIT_RESULT = {
  SUCCESS: { label: 'Thành công', tone: 'success' },
  FAILURE: { label: 'Thất bại', tone: 'destructive' },
  DENIED: { label: 'Bị từ chối', tone: 'warning' },
};

/** Các loại đối tượng và hành động mà backend đang ghi vào nhật ký. */
export const AUDIT_ENTITIES = {
  PRODUCT: 'Sản phẩm', PRODUCT_VARIANT: 'Cỡ áo', ORDER: 'Đơn hàng', CUSTOMER: 'Khách hàng', ACCOUNT: 'Tài khoản quản trị',
  SESSION: 'Phiên đăng nhập', SYSTEM_CONFIGURATION: 'Cài đặt', AUDIT_LOG: 'Nhật ký', API: 'Truy cập API',
};

export const AUDIT_ACTIONS = {
  ADMIN_PRODUCT_CREATED: 'Thêm sản phẩm',
  ADMIN_PRODUCT_UPDATED: 'Sửa sản phẩm',
  ADMIN_PRODUCT_COPIED: 'Sao chép sản phẩm',
  ADMIN_PRODUCT_STATUS_UPDATED: 'Đổi trạng thái sản phẩm',
  ADMIN_PRODUCTS_BULK_COPIED: 'Sao chép nhiều sản phẩm',
  ADMIN_PRODUCTS_BULK_DELETED: 'Xóa sản phẩm',
  ADMIN_PRODUCT_VARIANT_CREATED: 'Thêm cỡ áo',
  ADMIN_PRODUCT_VARIANT_DELETED: 'Xóa cỡ áo',
  ADMIN_PRODUCT_VARIANT_STATUS_UPDATED: 'Đổi trạng thái cỡ áo',
  ADMIN_INVENTORY_STOCK_ADJUSTED: 'Chỉnh tồn kho',
  ADMIN_ORDER_CONFIRMED: 'Xác nhận đơn',
  ADMIN_ORDER_REJECTED: 'Từ chối đơn',
  ADMIN_ORDER_SHIPPED: 'Giao cho vận chuyển',
  ADMIN_ORDER_DELIVERED: 'Xác nhận đã giao',
  ADMIN_ORDER_CANCELLED_AFTER_DELIVERY_FAILURE: 'Hủy đơn giao không thành công',
  ADMIN_COD_PAYMENT_CONFIRMED: 'Xác nhận đã thu tiền mặt',
  ADMIN_BANK_TRANSFER_CONFIRMED: 'Xác nhận chuyển khoản',
  SYSTEM_BANK_TRANSFER_EXPIRED: 'Hủy đơn quá hạn chuyển khoản',
  CUSTOMER_ORDER_CANCELLED: 'Khách hủy đơn',
  ADMIN_CUSTOMER_LOCKED: 'Khóa khách hàng',
  ADMIN_CUSTOMER_UNLOCKED: 'Mở khóa khách hàng',
  ADMIN_SETTINGS_UPDATED: 'Đổi cài đặt',
  ADMIN_PROFILE_UPDATED: 'Sửa hồ sơ quản trị viên',
  ADMIN_LOGIN_SUCCEEDED: 'Đăng nhập quản trị',
  ADMIN_LOGIN_FAILED: 'Đăng nhập quản trị sai',
  ADMIN_SESSION_REVOKED: 'Thu hồi phiên đăng nhập',
  ADMIN_AUDIT_LOG_EXPORTED: 'Xuất nhật ký',
  SECURITY_ACCESS_DENIED: 'Chặn truy cập trái phép',
};
