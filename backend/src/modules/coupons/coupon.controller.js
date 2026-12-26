import {
  createAdminCoupon, getAdminCoupon, listAdminCoupons, listPublicCoupons,
  updateAdminCoupon, updateAdminCouponStatus, validateCustomerCoupon,
} from './coupon.service.js';

export async function listPublicCouponsController(req, res) {
  const result = await listPublicCoupons(req.validatedQuery);
  return res.status(200).json({ success: true, data: result, message: 'Coupons retrieved successfully.' });
}
export async function validateCustomerCouponController(req, res) {
  const result = await validateCustomerCoupon(req.account.id, req.validatedBody.code, req.validatedBody.cartItemIds);
  return res.status(200).json({ success: true, data: result, message: 'Coupon validated successfully.' });
}
export async function listAdminCouponsController(req, res) {
  const result = await listAdminCoupons(req.validatedQuery);
  return res.status(200).json({ success: true, data: result, message: 'Admin coupons retrieved successfully.' });
}
export async function getAdminCouponController(req, res) {
  const coupon = await getAdminCoupon(req.validatedParams.couponId);
  return res.status(200).json({ success: true, data: { coupon }, message: 'Coupon retrieved successfully.' });
}
export async function createAdminCouponController(req, res) {
  const coupon = await createAdminCoupon(req.validatedBody);
  return res.status(201).json({ success: true, data: { coupon }, message: 'Coupon created successfully.' });
}
export async function updateAdminCouponController(req, res) {
  const coupon = await updateAdminCoupon(req.validatedParams.couponId, req.validatedBody);
  return res.status(200).json({ success: true, data: { coupon }, message: 'Coupon updated successfully.' });
}
export async function updateAdminCouponStatusController(req, res) {
  const coupon = await updateAdminCouponStatus(req.validatedParams.couponId, req.validatedBody.status);
  return res.status(200).json({ success: true, data: { coupon }, message: 'Coupon status updated successfully.' });
}
