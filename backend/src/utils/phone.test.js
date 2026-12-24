import assert from 'node:assert/strict';
import test from 'node:test';
import { maskPhone, normalizePhone } from './phone.js';

test('phone normalization accepts common ways of writing the same number', () => {
  for (const value of [
    '0912345678', ' 0912 345 678 ', '0912.345.678', '0912-345-678',
    '+84912345678', '+84 912 345 678', '84912345678', ' 84912345678',
  ]) {
    assert.equal(normalizePhone(value), '0912345678', value);
  }
});

test('phone normalization rejects values that are not a 10-digit local number', () => {
  for (const value of ['', '912345678', '091234567', '09123456789', '+1912345678', '09123abc78', null, undefined, 912345678]) {
    assert.equal(normalizePhone(value), null, String(value));
  }
  // A local number that merely starts with 084 is left untouched.
  assert.equal(normalizePhone('0841234567'), '0841234567');
});

test('phone masking keeps only the first and last three digits', () => {
  assert.equal(maskPhone('0912345678'), '091****678');
  assert.equal(maskPhone('12345'), '*****');
  assert.equal(maskPhone(null), '');
});
