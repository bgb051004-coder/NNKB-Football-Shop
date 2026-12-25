import assert from 'node:assert/strict';
import test from 'node:test';
import { ANNOUNCEMENT_MAX_LENGTH, updateAnnouncementSchema } from './announcement.validation.js';

test('announcement accepts trimmed text and may be empty while disabled', () => {
  assert.deepEqual(updateAnnouncementSchema.parse({ enabled: true, text: '  Giảm giá áo sân nhà ' }), { enabled: true, text: 'Giảm giá áo sân nhà' });
  assert.deepEqual(updateAnnouncementSchema.parse({ enabled: false, text: '' }), { enabled: false, text: '' });
});

test('announcement rejects blank enabled text, long text, missing and unknown fields', () => {
  for (const value of [
    {},
    { enabled: true },
    { enabled: true, text: '   ' },
    { enabled: 'true', text: 'Sale' },
    { enabled: false, text: 'a'.repeat(ANNOUNCEMENT_MAX_LENGTH + 1) },
    { enabled: true, text: 'Sale', extra: true },
  ]) {
    assert.equal(updateAnnouncementSchema.safeParse(value).success, false);
  }
});
