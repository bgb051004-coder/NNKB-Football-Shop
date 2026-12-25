// Receiving account for VietQR transfers. Returns null when a variable is
// missing or malformed, which turns the payment method off.
export function getBankTransferConfig(env = process.env) {
  const bankBin = env.BANK_BIN?.trim() ?? '';
  const accountNumber = env.BANK_ACCOUNT_NUMBER?.trim() ?? '';
  const accountName = env.BANK_ACCOUNT_NAME?.trim() ?? '';

  if (!/^\d{6}$/.test(bankBin)) return null;
  if (!/^[A-Za-z0-9]{1,19}$/.test(accountNumber)) return null;
  if (!accountName) return null;

  return { bankBin, accountNumber, accountName };
}
