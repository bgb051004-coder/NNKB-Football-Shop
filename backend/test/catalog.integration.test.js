import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test, { after } from 'node:test';
import { loadDevelopmentEnvironment } from '../src/config/development-environment.js';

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
  const first = await createCatalogEntry('category', {
    name: `Áo Đấu ${suffix}`,
  });
  createdCategoryIds.push(first.id);

  await assert.rejects(
    createCatalogEntry('category', { name: `ao dau ${suffix}` }),
    (error) => error instanceof AppError
      && error.status === 409
      && error.code === 'CATEGORY_NAME_CONFLICT'
  );
});

test('renaming a Category stores the helper-generated normalized name', async () => {
  const first = await createCatalogEntry('category', {
    name: `Initial ${suffix}`,
  });
  createdCategoryIds.push(first.id);

  await updateCatalogEntry('category', first.id, {
    name: `Áo Đấu Rename ${suffix}`,
  });
  const stored = await prisma.category.findUnique({
    where: { id: first.id },
    select: { normalizedName: true },
  });

  assert.equal(stored.normalizedName, `ao dau rename ${suffix}`);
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
    name: `Season ${suffix}`,
    startYear: 2025,
    endYear: 2026,
  });
  createdSeasonIds.push(season.id);

  await assert.rejects(
    updateSeason(season.id, { startYear: 2027 }),
    (error) => error instanceof AppError
      && error.status === 422
      && error.code === 'VALIDATION_ERROR'
  );

  const updated = await updateSeason(season.id, { startYear: 2026 });
  assert.equal(updated.startYear, 2026);
  assert.equal(updated.endYear, 2026);
});

test('Season CHECK constraint rejects an inverted year range', async () => {
  const id = randomUUID();

  await assert.rejects(
    pool.query(
      `INSERT INTO "seasons"
        ("id", "name", "start_year", "end_year", "status", "created_at", "updated_at")
       VALUES ($1::uuid, $2, 2030, 2029, 'ACTIVE'::catalog_status, NOW(), NOW())`,
      [id, `test-${suffix}`]
    ),
    (error) => error.code === '23514'
      && error.constraint === 'seasons_years_order_check'
  );
});
