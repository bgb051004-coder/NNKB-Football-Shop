import { normalizeCatalogName } from './name-normalization.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadDevelopmentEnvironment } from '../../config/development-environment.js';

function safeErrorMetadata(error) {
  return {
    errorName: typeof error?.name === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(error.name)
      ? error.name
      : 'Error',
    errorCode: typeof error?.code === 'string'
      && /^[A-Z0-9_]{1,80}$/.test(error.code)
      ? error.code
      : 'UNKNOWN',
  };
}

export function prepareNormalizedRows(entity, rows) {
  const normalizedRows = rows.map((row) => ({
    id: row.id,
    name: row.name,
    normalizedName: normalizeCatalogName(row.name),
  }));
  const groups = new Map();

  for (const row of normalizedRows) {
    if (!row.normalizedName) {
      throw new Error(
        `${entity} ${row.id} (${JSON.stringify(row.name)}) normalizes to an empty name.`
      );
    }

    const group = groups.get(row.normalizedName) ?? [];
    group.push(row);
    groups.set(row.normalizedName, group);
  }

  const duplicates = [...groups.entries()]
    .filter(([, group]) => group.length > 1)
    .map(([normalizedName, group]) => ({ normalizedName, rows: group }));

  return { normalizedRows, duplicates };
}

function formatDuplicates(entity, duplicates) {
  return duplicates.map(({ normalizedName, rows }) => (
    `${entity} normalizedName=${JSON.stringify(normalizedName)}: ${
      rows.map(({ id, name }) => `${id} (${JSON.stringify(name)})`).join(', ')
    }`
  ));
}

export async function backfillNormalizedNames(database) {
  if (!database) {
    loadDevelopmentEnvironment();
  }
  const targetDatabase = database
    || (await import('../../config/prisma.js')).default;

  return targetDatabase.$transaction(async (transaction) => {
    await transaction.$executeRaw`
      LOCK TABLE "categories", "teams", "seasons"
      IN SHARE ROW EXCLUSIVE MODE
    `;

    const [categories, teams, seasons] = await Promise.all([
      transaction.category.findMany({ select: { id: true, name: true } }),
      transaction.team.findMany({ select: { id: true, name: true } }),
      transaction.season.findMany({ select: { id: true, name: true } }),
    ]);

    if (seasons.length > 0) {
      throw new Error(
        `Season rows need startYear and endYear assigned before finalizing this migration: ${
          seasons.map(({ id, name }) => `${id} (${JSON.stringify(name)})`).join(', ')
        }`
      );
    }

    const categoryResult = prepareNormalizedRows('Category', categories);
    const teamResult = prepareNormalizedRows('Team', teams);
    const duplicates = [
      ...formatDuplicates('Category', categoryResult.duplicates),
      ...formatDuplicates('Team', teamResult.duplicates),
    ];

    if (duplicates.length > 0) {
      throw new Error(
        `Normalized-name duplicates found; no rows were changed:\n${duplicates.join('\n')}`
      );
    }

    for (const row of categoryResult.normalizedRows) {
      await transaction.category.update({
        where: { id: row.id },
        data: { normalizedName: row.normalizedName },
      });
    }

    for (const row of teamResult.normalizedRows) {
      await transaction.team.update({
        where: { id: row.id },
        data: { normalizedName: row.normalizedName },
      });
    }

    return {
      categoriesUpdated: categoryResult.normalizedRows.length,
      teamsUpdated: teamResult.normalizedRows.length,
    };
  }, { isolationLevel: 'Serializable' });
}

async function main() {
  let database;
  try {
    loadDevelopmentEnvironment();
    database = (await import('../../config/prisma.js')).default;
    const result = await backfillNormalizedNames(database);
    console.log(JSON.stringify(result));
  } catch (error) {
    console.error('Catalog backfill failed.', safeErrorMetadata(error));
    process.exitCode = 1;
  } finally {
    if (database) {
      await database.$disconnect();
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
