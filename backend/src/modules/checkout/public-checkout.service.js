import prisma from '../../config/prisma.js';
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
  const bankTransfer = {
    enabled: process.env.BANK_TRANSFER_ENABLED === 'true',
    bankBin: process.env.BANK_TRANSFER_BANK_BIN || '970415',
    bankCode: process.env.BANK_TRANSFER_BANK_CODE || 'ICB',
    bankName: process.env.BANK_TRANSFER_BANK_NAME || 'VietinBank',
    accountNumber: process.env.BANK_TRANSFER_ACCOUNT_NUMBER || '',
    accountName: process.env.BANK_TRANSFER_ACCOUNT_NAME || '',
  };
  bankTransfer.enabled = bankTransfer.enabled && Boolean(bankTransfer.accountNumber && bankTransfer.accountName);
  return { shippingFee, bankTransfer };
}
