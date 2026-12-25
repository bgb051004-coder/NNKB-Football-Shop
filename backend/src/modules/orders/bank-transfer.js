import { getBankTransferConfig } from '../../config/bank-transfer.js';
import { buildTransferContent, buildVietQrPayload } from './vietqr.js';

export const BANK_TRANSFER_WINDOW_MS = 30 * 60 * 1000;

// Payment instructions for an order still waiting for its transfer, else null.
export function buildBankTransferInstructions(order, config = getBankTransferConfig()) {
  if (
    !config
    || order.paymentMethod !== 'BANK_TRANSFER'
    || order.paymentStatus !== 'UNPAID'
    || order.status !== 'PENDING_CONFIRMATION'
  ) {
    return null;
  }

  const content = buildTransferContent(order.orderCode);
  const amount = order.totalAmount.toString();
  return {
    qrPayload: buildVietQrPayload({ ...config, amount, content }),
    ...config,
    amount,
    content,
    expiresAt: new Date(order.createdAt.getTime() + BANK_TRANSFER_WINDOW_MS),
  };
}
