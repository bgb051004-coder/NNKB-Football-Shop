import assert from 'node:assert/strict';
import test from 'node:test';
import { escapeLikePattern, normalizeKeyword } from '../../utils/search-text.js';
import { publicProductSuggestQuerySchema } from './public-product.validation.js';

test('suggestion query needs at least 2 real characters', () => {
  assert.deepEqual(publicProductSuggestQuerySchema.parse({ q: ' áo ' }), { q: 'áo', limit: 8 });
  assert.equal(publicProductSuggestQuerySchema.safeParse({}).success, false);
  assert.equal(publicProductSuggestQuerySchema.safeParse({ q: 'a' }).success, false);
  assert.equal(publicProductSuggestQuerySchema.safeParse({ q: '  a  ' }).success, false);
  // Combining marks alone normalize to nothing and would match every product.
  assert.equal(publicProductSuggestQuerySchema.safeParse({ q: '\u0301\u0301\u0301' }).success, false);
  assert.equal(publicProductSuggestQuerySchema.safeParse({ q: 'x'.repeat(101) }).success, false);
});

test('suggestion query limits the number of results to 8', () => {
  assert.equal(publicProductSuggestQuerySchema.parse({ q: 'real', limit: '3' }).limit, 3);
  assert.equal(publicProductSuggestQuerySchema.safeParse({ q: 'real', limit: '9' }).success, false);
  assert.equal(publicProductSuggestQuerySchema.safeParse({ q: 'real', limit: '0' }).success, false);
});

test('search text helpers remove diacritics and escape LIKE wildcards', () => {
  assert.equal(normalizeKeyword('  Đội Tuyển VIỆT Nam '), 'doi tuyen viet nam');
  assert.equal(escapeLikePattern('100%_\\'), '100\\%\\_\\\\');
});
