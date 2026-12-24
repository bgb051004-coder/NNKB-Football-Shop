import { getPublicCheckoutConfig } from './public-checkout.service.js';

export async function getPublicCheckoutConfigController(req, res) {
  const config = await getPublicCheckoutConfig();
  return res.status(200).json({
    success: true,
    data: config,
    message: 'Checkout configuration retrieved successfully.',
  });
}
