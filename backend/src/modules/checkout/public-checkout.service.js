import prisma from '../../config/prisma.js';
import { getBankTransferConfig } from '../../config/bank-transfer.js';
import { AppError } from '../../utils/app-error.js';

const SHIPPING_FEE_KEY = 'shipping_fee';

export async function getPublicCheckoutConfig() {
  const configuration = await prisma.systemConfiguration.findUnique({
    where: { configKey: SHIPPING_FEE_KEY },
    select: { configValue: true },
  });
  const shippingFee = configuration?.configValue;
  if (!Number.isSafeInteger(shippingFee) || shippingFee < 0) {
    throw new AppError(503, 'SHIPPING_FEE_UNAVAILABLE', 'Shipping fee is not configured correctly.');
  }
  return {
    shippingFee,
    paymentMethods: getBankTransferConfig() ? ['COD', 'BANK_TRANSFER'] : ['COD'],
  };
}
