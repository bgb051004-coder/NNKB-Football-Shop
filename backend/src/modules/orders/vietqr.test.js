import assert from 'node:assert/strict';
import test from 'node:test';
import { getBankTransferConfig } from '../../config/bank-transfer.js';
import { buildBankTransferInstructions } from './bank-transfer.js';
import { buildTransferContent, buildVietQrPayload, crc16 } from './vietqr.js';

// Sample transfer QR published in the NAPAS VietQR specification.
const NAPAS_SAMPLE = '00020101021238570010A00000072701270006970403011300110123456780208QRIBFTTA'
  + '530370454061800005802VN62340107NPS68690819thanh toan don hang63042E2E';

const input = {
  bankBin: '970403', accountNumber: '0011012345678', accountName: 'Cửa hàng Đá Bóng',
  amount: '180000', content: 'DH000001',
};

function parseFields(text) {
  const fields = [];
  for (let index = 0; index < text.length;) {
    const length = Number(text.slice(index + 2, index + 4));
    fields.push([text.slice(index, index + 2), text.slice(index + 4, index + 4 + length)]);
    index += 4 + length;
  }
  return fields;
}

test('CRC matches the standard check value and the NAPAS sample', () => {
  assert.equal(crc16('123456789'), '29B1');
  assert.equal(crc16(NAPAS_SAMPLE.slice(0, -4)), '2E2E');
});

test('VietQR payload has every required field in order', () => {
  const payload = buildVietQrPayload(input);
  const fields = parseFields(payload);
  assert.deepEqual(fields.slice(0, -1), [
    ['00', '01'],
    ['01', '11'],
    ['38', '0010A00000072701270006970403011300110123456780208QRIBFTTA'],
    ['52', '0000'],
    ['53', '704'],
    ['54', '180000'],
    ['58', 'VN'],
    ['59', 'CUA HANG DA BONG'],
    ['60', 'VIET NAM'],
    ['62', '0808DH000001'],
  ]);
  assert.deepEqual(fields.at(-1), ['63', crc16(payload.slice(0, -4))]);
  // The beneficiary block is identical to the one in the NAPAS sample.
  assert.equal(fields[2][1], parseFields(NAPAS_SAMPLE)[2][1]);
});

test('transfer content keeps unaccented letters and digits only', () => {
  assert.equal(buildTransferContent('DH-000123'), 'DH000123');
  assert.equal(buildTransferContent('đh 12_3'), 'DH123');
});

test('bank transfer needs a complete, well-formed receiving account', () => {
  const env = { BANK_BIN: '970403', BANK_ACCOUNT_NUMBER: '0011012345678', BANK_ACCOUNT_NAME: 'SHOP' };
  assert.deepEqual(getBankTransferConfig(env), { bankBin: '970403', accountNumber: '0011012345678', accountName: 'SHOP' });
  for (const broken of [{ BANK_BIN: '' }, { BANK_BIN: '97040' }, { BANK_ACCOUNT_NUMBER: undefined }, { BANK_ACCOUNT_NUMBER: '12 34' }, { BANK_ACCOUNT_NAME: ' ' }]) {
    assert.equal(getBankTransferConfig({ ...env, ...broken }), null);
  }
});

test('payment instructions exist only while the transfer is still expected', () => {
  const config = { bankBin: '970403', accountNumber: '0011012345678', accountName: 'SHOP' };
  const order = {
    orderCode: 'DH-000001', paymentMethod: 'BANK_TRANSFER', paymentStatus: 'UNPAID',
    status: 'PENDING_CONFIRMATION', totalAmount: 180000n, createdAt: new Date('2026-12-24T10:00:00.000Z'),
  };
  const instructions = buildBankTransferInstructions(order, config);
  assert.equal(instructions.amount, '180000');
  assert.equal(instructions.content, 'DH000001');
  assert.equal(instructions.expiresAt.toISOString(), '2026-12-24T10:30:00.000Z');
  assert.equal(buildBankTransferInstructions({ ...order, paymentMethod: 'COD' }, config), null);
  assert.equal(buildBankTransferInstructions({ ...order, paymentStatus: 'PAID' }, config), null);
  assert.equal(buildBankTransferInstructions({ ...order, status: 'CANCELLED' }, config), null);
  assert.equal(buildBankTransferInstructions(order, null), null);
});
