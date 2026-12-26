import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test, { after } from 'node:test';
import { loadDevelopmentEnvironment } from '../src/config/development-environment.js';
import { normalizeCatalogName } from '../src/modules/catalog/name-normalization.js';

loadDevelopmentEnvironment();

const [{ default: pg }, { default: prisma }, { AppError }, catalogService, seasonService] =
  await Promise.all([
    import('pg'),
    import('../src/config/prisma.js'),
    import('../src/utils/app-error.js'),
    import('../src/modules/catalog/catalog.service.js'),
    import('../src/modules/catalog/season.service.js'),
  ]);
const { createCatalogEntry, updateCatalogEntry } = catalogService;
const { createSeason, updateSeason } = seasonService;

const suffix = randomUUID();
const createdCategoryIds = [];
const createdTeamIds = [];
const createdSeasonIds = [];
const databaseUrl = process.env.DATABASE_URL;
const databaseHost = databaseUrl ? new URL(databaseUrl).hostname : '';

if (!['localhost', '127.0.0.1', '::1'].includes(databaseHost)) {
  throw new Error('Catalog integration tests are restricted to a local PostgreSQL database.');
}

const pool = new pg.Pool({ connectionString: databaseUrl });

after(async () => {
  if (createdCategoryIds.length > 0) {
    await prisma.category.deleteMany({
      where: { id: { in: createdCategoryIds } },
    });
  }

  if (createdTeamIds.length > 0) {
    await prisma.team.deleteMany({
      where: { id: { in: createdTeamIds } },
    });
  }

  if (createdSeasonIds.length > 0) {
    await prisma.season.deleteMany({
      where: { id: { in: createdSeasonIds } },
    });
  }

  await pool.end();
  await prisma.$disconnect();
});

test('Category rejects duplicate normalized names', async () => {
  const existing = await prisma.category.findUnique({
    where: { normalizedName: 'clb' },
  });

  assert.ok(existing, 'CLB category should already exist');

  await assert.rejects(
    createCatalogEntry('category', { name: 'clb' }),
    (error) => error instanceof AppError
      && error.status === 409
      && error.code === 'CATEGORY_NAME_CONFLICT'
  );
});

test('updating a Category preserves its normalized canonical name', async () => {
  const existing = await prisma.category.findUnique({
    where: { normalizedName: 'clb' },
  });

  assert.ok(existing, 'CLB category should already exist');

    await updateCatalogEntry('category', existing.id, {
    name: existing.name,
  });

  const stored = await prisma.category.findUnique({
    where: { id: existing.id },
    select: { name: true, normalizedName: true },
  });

  assert.equal(stored.name, existing.name);
  assert.equal(
    stored.normalizedName,
    normalizeCatalogName(existing.name)
  );
});

test('Team database UNIQUE constraint resolves concurrent creates', async () => {
  const name = `Đội Bóng ${suffix}`;
  const outcomes = await Promise.allSettled([
    createCatalogEntry('team', { name }),
    createCatalogEntry('team', { name }),
  ]);
  const created = outcomes.filter((outcome) => outcome.status === 'fulfilled');
  const rejected = outcomes.filter((outcome) => outcome.status === 'rejected');

  createdTeamIds.push(...created.map((outcome) => outcome.value.id));
  assert.equal(created.length, 1);
  assert.equal(rejected.length, 1);
  assert.ok(rejected[0].reason instanceof AppError);
  assert.equal(rejected[0].reason.code, 'TEAM_NAME_CONFLICT');
});

test('Season PATCH validates merged years before updating', async () => {
  const season = await createSeason({
    seasonType: 'CLUB',
    startYear: 2025,
    endYear: 2026,
  });
  createdSeasonIds.push(season.id);

  await assert.rejects(
    updateSeason(season.id, { startYear: 2027, endYear: 2027 }),
    (error) => error instanceof AppError
      && error.status === 422
      && error.code === 'VALIDATION_ERROR'
  );

  const updated = await updateSeason(season.id, { startYear: 2026, endYear: 2027 });
  assert.equal(updated.name, '2026/27');
  assert.equal(updated.startYear, 2026);
  assert.equal(updated.endYear, 2027);
});

test('Season identity is unique by type and generated name', async () => {
  const year = 1900 + (Number.parseInt(suffix.replace(/-/g, '').slice(0, 8), 16) % 298);
  const first = await createSeason({ seasonType: 'CLUB', startYear: year, endYear: year + 1 });
  createdSeasonIds.push(first.id);
  assert.equal(first.name, `${year}/${String(year + 1).slice(-2)}`);
  await assert.rejects(
    createSeason({ seasonType: 'CLUB', startYear: year, endYear: year + 1 }),
    (error) => error instanceof AppError
      && error.status === 409
      && error.code === 'SEASON_NAME_CONFLICT'
  );
});
