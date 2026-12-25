/** Mã BIN của các ngân hàng hay dùng. Mã lạ thì hiện chính mã đó. */
const BANK_NAMES = {
  970403: 'Sacombank',
  970405: 'Agribank',
  970407: 'Techcombank',
  970415: 'VietinBank',
  970416: 'ACB',
  970418: 'BIDV',
  970422: 'MB Bank',
  970423: 'TPBank',
  970426: 'MSB',
  970431: 'Eximbank',
  970432: 'VPBank',
  970436: 'Vietcombank',
  970437: 'HDBank',
  970440: 'SeABank',
  970441: 'VIB',
  970443: 'SHB',
  970448: 'OCB',
};

export function bankName(bin) {
  return BANK_NAMES[bin] || `Mã ngân hàng ${bin}`;
}

/** 125000 ms thành "02:05". */
export function formatCountdown(milliseconds) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return [Math.floor(seconds / 60), seconds % 60].map((part) => String(part).padStart(2, '0')).join(':');
}
