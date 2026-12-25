const NAPAS_GUID = 'A000000727';
const SERVICE_ACCOUNT_TRANSFER = 'QRIBFTTA';
const MERCHANT_CITY = 'VIET NAM';

// One EMVCo field: 2-character ID, 2-digit length, value.
function field(id, value) {
  if (value.length > 99) throw new RangeError(`VietQR field ${id} is too long.`);
  return `${id}${String(value.length).padStart(2, '0')}${value}`;
}

// CRC-16/CCITT-FALSE: initial value 0xFFFF, polynomial 0x1021.
export function crc16(text) {
  let crc = 0xffff;
  for (const byte of Buffer.from(text, 'utf8')) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function toAsciiUpper(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'D')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Banks may drop punctuation, so the transfer note keeps letters and digits only.
export function buildTransferContent(orderCode) {
  return toAsciiUpper(orderCode).replace(/ /g, '');
}

export function buildVietQrPayload({ bankBin, accountNumber, accountName, amount, content }) {
  const beneficiary = field('00', bankBin) + field('01', accountNumber);
  const payload = [
    field('00', '01'),
    field('01', '11'),
    field('38', field('00', NAPAS_GUID) + field('01', beneficiary) + field('02', SERVICE_ACCOUNT_TRANSFER)),
    field('52', '0000'),
    field('53', '704'),
    field('54', BigInt(amount).toString()),
    field('58', 'VN'),
    field('59', toAsciiUpper(accountName).slice(0, 25).trim()),
    field('60', MERCHANT_CITY),
    field('62', field('08', content)),
    '6304',
  ].join('');

  return payload + crc16(payload);
}
