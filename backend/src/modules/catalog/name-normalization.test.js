import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeCatalogName } from './name-normalization.js';
import { backfillNormalizedNames } from './backfill-normalized-names.js';
import {
  createCatalogEntrySchema,
  catalogListQuerySchema,
  updateCatalogEntrySchema,
} from './catalog.validation.js';
import { createSeasonSchema, updateSeasonSchema } from './season.validation.js';

test('normalizes case and Vietnamese diacritics', () => {
  assert.equal(normalizeCatalogName('ÁO ĐẤU'), 'ao dau');
  assert.equal(normalizeCatalogName('ao dau'), 'ao dau');
  assert.equal(normalizeCatalogName('Đội Bóng'), 'doi bong');
  assert.equal(normalizeCatalogName('đội bóng'), 'doi bong');
});

test('trims and collapses Unicode whitespace', () => {
  assert.equal(
    normalizeCatalogName('\uFEFF  Áo\u00A0\t  Đấu  \uFEFF'),
    'ao dau'
  );
});

test('removes combining marks across Unicode scripts', () => {
  assert.equal(normalizeCatalogName('A\u0301o'), 'ao');
  assert.equal(normalizeCatalogName('\u0915\u093F'), '\u0915');
  assert.equal(normalizeCatalogName('a\u034F'), 'a');
});

test('does not transliterate characters outside the specified rules', () => {
  assert.equal(normalizeCatalogName('Æther'), 'æther');
  assert.equal(normalizeCatalogName('ΟΣ'), 'ος');
  assert.equal(normalizeCatalogName('ς σ'), 'ς σ');
});

test('rejects non-string input', () => {
  assert.throws(() => normalizeCatalogName(null), TypeError);
});

test('clients cannot submit normalizedName', () => {
  assert.equal(
    createCatalogEntrySchema.safeParse({
      name: 'Category',
      normalizedName: 'client-controlled',
    }).success,
    false
  );
  assert.equal(
    updateCatalogEntrySchema.safeParse({
      name: 'Category',
      normalizedName: 'client-controlled',
    }).success,
    false
  );
});

test('catalog list query defaults match the API pagination contract', () => {
  assert.deepEqual(catalogListQuerySchema.parse({}), {
    page: 1,
    limit: 10,
    sortBy: 'name',
    sortOrder: 'asc',
  });
});

test('Season validation enforces integer years and startYear <= endYear', () => {
  assert.equal(
    createSeasonSchema.safeParse({
      name: 'Season',
      startYear: 2025,
      endYear: 2024,
    }).success,
    false
  );
  assert.equal(
    createSeasonSchema.safeParse({
      name: 'Season',
      startYear: '2024',
      endYear: 2025,
    }).success,
    false
  );
  assert.equal(
    updateSeasonSchema.safeParse({ endYear: 2024 }).success,
    true
  );
});

test('official season formats distinguish club and national-team seasons', () => {
  assert.equal(createSeasonSchema.safeParse({
    seasonType: 'CLUB',
    startYear: 2025,
    endYear: 2026,
  }).success, true);
  assert.equal(createSeasonSchema.safeParse({
    seasonType: 'NATIONAL',
    startYear: 2026,
    endYear: 2026,
  }).success, true);
  assert.equal(createSeasonSchema.safeParse({
    seasonType: 'CLUB',
    startYear: 2025,
    endYear: 2025,
  }).success, false);
  assert.equal(createSeasonSchema.safeParse({
    seasonType: 'NATIONAL',
    startYear: 2026,
    endYear: 2027,
  }).success, false);
});

test('backfill detects normalized duplicates before updating any rows', async () => {
  const updates = [];
  const transaction = {
    $executeRaw: async () => 0,
    category: {
      findMany: async () => [
        { id: 'category-1', name: 'Áo Đấu' },
        { id: 'category-2', name: 'ao dau' },
      ],
      update: async (input) => updates.push(input),
    },
    team: {
      findMany: async () => [],
      update: async (input) => updates.push(input),
    },
    season: {
      findMany: async () => [],
    },
  };
  const database = {
    $transaction: async (callback) => callback(transaction),
  };

  await assert.rejects(
    backfillNormalizedNames(database),
    (error) => error.message.includes('category-1 ("Áo Đấu")')
      && error.message.includes('category-2 ("ao dau")')
      && error.message.includes('no rows were changed')
  );
  assert.deepEqual(updates, []);
});
