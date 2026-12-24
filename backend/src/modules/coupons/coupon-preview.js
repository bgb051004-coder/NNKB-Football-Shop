import { AppError } from '../../utils/app-error.js';

const invalidMessages = {
  CART_EMPTY: 'Giỏ hàng đang trống.',
  CART_NOT_CHECKOUT_READY: 'Giỏ hàng có sản phẩm hết hàng hoặc ngừng bán.',
  COUPON_NOT_FOUND: 'Mã giảm giá không tồn tại.',
  COUPON_INACTIVE: 'Mã giảm giá đã ngừng áp dụng.',
  COUPON_NOT_STARTED: 'Mã giảm giá chưa đến thời gian áp dụng.',
  COUPON_EXPIRED: 'Mã giảm giá đã hết hạn.',
  COUPON_EXHAUSTED: 'Mã giảm giá đã hết lượt sử dụng.',
  MIN_ORDER_AMOUNT_NOT_MET: 'Giỏ hàng chưa đạt giá trị tối thiểu của mã.',
};

// Turns the result of the existing Coupon validation into a preview. An invalid
// Coupon is an expected answer here; any other error is passed on unchanged.
export async function buildCouponPreview(code, validate) {
  try {
    const { coupon, subtotal } = await validate();
    return {
      valid: true,
      reasonCode: null,
      message: 'Mã giảm giá hợp lệ.',
      code: coupon.code,
      discountAmount: coupon.discountAmount,
      subtotal,
    };
  } catch (error) {
    if (!(error instanceof AppError) || !Object.hasOwn(invalidMessages, error.code)) {
      throw error;
    }
    return {
      valid: false,
      reasonCode: error.code,
      message: invalidMessages[error.code],
      code: code.trim().toUpperCase(),
      discountAmount: '0',
      subtotal: null,
    };
  }
}
