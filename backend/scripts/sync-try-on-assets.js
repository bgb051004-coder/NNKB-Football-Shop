import { readdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import prisma from '../src/config/prisma.js';

const backendDirectory = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '..'
);

const assetDirectory = resolve(
  backendDirectory,
  'storage',
  'try-on',
  'assets'
);

const STORAGE_PREFIX = 'try-on/assets';

const FILE_PATTERN =
  /^([A-Z0-9]{2,20})_(HOME|AWAY|THIRD|UNKNOWN)_(FRONT|BACK|SIDE|UNKNOWN)_(\d{3})\.(jpg|png)$/;

function parseAssetFile(fileName) {
  const match = FILE_PATTERN.exec(fileName);

  if (!match) {
    throw new Error(`Invalid asset filename: ${fileName}`);
  }

  const [, clubCode, kitType, viewType] = match;
  const assetCode = fileName.slice(0, fileName.lastIndexOf('.'));

  return {
    assetCode,
    fileName,
    storagePath: `${STORAGE_PREFIX}/${fileName}`,
    clubCode,
    kitType,
    viewType,
  };
}

async function main() {
  const entries = await readdir(assetDirectory, {
    withFileTypes: true,
  });

  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort();

  if (files.length === 0) {
    throw new Error('Try-On asset directory is empty.');
  }

  // Validate every file before writing anything to the database.
  const assets = files.map(parseAssetFile);
  const assetCodes = assets.map((asset) => asset.assetCode);

  if (new Set(assetCodes).size !== assetCodes.length) {
    throw new Error('Duplicate asset codes detected.');
  }

  const existingAssets = await prisma.tryOnAsset.findMany({
    where: {
      assetCode: {
        in: assetCodes,
      },
    },
    select: {
      assetCode: true,
      storagePath: true,
      fileName: true,
    },
  });

  const existingByCode = new Map(
    existingAssets.map((asset) => [asset.assetCode, asset])
  );

  // Never silently reuse an existing code pointing to another file.
  const conflicts = assets.filter((asset) => {
    const existing = existingByCode.get(asset.assetCode);

    return existing && (
      existing.storagePath !== asset.storagePath
      || existing.fileName !== asset.fileName
    );
  });

  if (conflicts.length > 0) {
    throw new Error(
      `Existing asset metadata conflicts: ${conflicts.map((asset) => asset.assetCode).join(', ')}`
    );
  }

  const newAssets = assets.filter(
    (asset) => !existingByCode.has(asset.assetCode)
  );

  let createdCount = 0;

  if (newAssets.length > 0) {
    const result = await prisma.tryOnAsset.createMany({
      data: newAssets,
      skipDuplicates: true,
    });

    createdCount = result.count;
  }

  console.log('\n=== Try-On Asset Sync ===');
  console.log(`Files scanned: ${files.length}`);
  console.log(`Already registered: ${existingAssets.length}`);
  console.log(`New records created: ${createdCount}`);
  console.log(`Skipped: ${files.length - createdCount}`);
  console.log('Sync completed.');
}

try {
  await main();
} catch (error) {
  console.error('Try-On asset sync failed:', error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
