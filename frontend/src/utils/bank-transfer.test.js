import assert from 'node:assert/strict';
import test from 'node:test';
import { bankName, formatCountdown } from './bank-transfer.js';

test('đếm ngược hiện phút và giây, không xuống dưới 0', () => {
  assert.equal(formatCountdown(30 * 60 * 1000), '30:00');
  assert.equal(formatCountdown(124_100), '02:05');
  assert.equal(formatCountdown(-5), '00:00');
});

test('mã ngân hàng lạ vẫn hiện được', () => {
  assert.equal(bankName('970436'), 'Vietcombank');
  assert.equal(bankName('999999'), 'Mã ngân hàng 999999');
});
