
import { createInterface } from 'node:readline/promises';

import {
  assertPrismaDevelopmentConfirmation,
  loadDevelopmentEnvironment,
  DEVELOPMENT_DATABASE_IDENTITY,
} from '../src/config/development-environment.js';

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

// ============================================================
// 1. DEVELOPMENT DATABASE GUARD
// ============================================================

const identity = loadDevelopmentEnvironment({
  requireShadowDatabase: false,
});

if (identity !== DEVELOPMENT_DATABASE_IDENTITY) {
  throw new Error(
    'P1 seed is restricted to the approved development database.'
  );
}

const confirmation = createInterface({
  input: process.stdin,
  output: process.stdout,
});

try {
  const answer = await confirmation.question(
    `This script will create/update P1_TEST_ records in ${identity}. ` +
    'Type the exact database identity to continue: '
  );

  assertPrismaDevelopmentConfirmation(identity, answer);
} finally {
  confirmation.close();
}

// Import Prisma only after validating the development environment.
const { default: prisma } = await import('../src/config/prisma.js');

// ============================================================
// 2. SEED DATA
// ============================================================

const categories = [
  {
    id: 'a1000000-0000-4000-8000-000000000001',
    name: 'CLB',
    normalizedName: 'clb',
    status: 'ACTIVE',
  },
  {
    id: 'a1000000-0000-4000-8000-000000000002',
    name: 'ĐTQG',
    normalizedName: 'dtqg',
    status: 'ACTIVE',
  },
];

const teams = [
  {
    id: 'a2000000-0000-4000-8000-000000000001',
    name: 'P1_TEST_Manchester City',
    normalizedName: 'p1_test_manchester city',
    teamType: 'CLUB',
    status: 'ACTIVE',
  },
  {
    id: 'a2000000-0000-4000-8000-000000000002',
    name: 'P1_TEST_Real Madrid',
    normalizedName: 'p1_test_real madrid',
    teamType: 'CLUB',
    status: 'ACTIVE',
  },
  {
    id: 'a2000000-0000-4000-8000-000000000003',
    name: 'P1_TEST_Vietnam',
    normalizedName: 'p1_test_vietnam',
    teamType: 'NATIONAL',
    status: 'ACTIVE',
  },
];

const seasons = [
  {
    id: 'a3000000-0000-4000-8000-000000000001',
    name: '2024/25',
    seasonType: 'CLUB',
    startYear: 2024,
    endYear: 2025,
    status: 'ACTIVE',
  },
  {
    id: 'a3000000-0000-4000-8000-000000000002',
    name: '2025/26',
    seasonType: 'CLUB',
    startYear: 2025,
    endYear: 2026,
    status: 'ACTIVE',
  },
  {
    id: 'a3000000-0000-4000-8000-000000000003',
    name: '2026',
    seasonType: 'NATIONAL',
    startYear: 2026,
    endYear: 2026,
    status: 'ACTIVE',
  },
];

const products = [
  {
    id: 'a4000000-0000-4000-8000-000000000001',
    name: 'P1_TEST_Manchester City 2024/25 HOME',
    categoryId: categories[0].id,
    teamId: teams[0].id,
    seasonId: seasons[0].id,
    shirtType: 'HOME',
    price: 899000,
    status: 'ACTIVE',
  },
  {
    id: 'a4000000-0000-4000-8000-000000000002',
    name: 'P1_TEST_Manchester City 2025/26 AWAY',
    categoryId: categories[0].id,
    teamId: teams[0].id,
    seasonId: seasons[1].id,
    shirtType: 'AWAY',
    price: 899000,
    status: 'ACTIVE',
  },
  {
    id: 'a4000000-0000-4000-8000-000000000003',
    name: 'P1_TEST_Real Madrid 2024/25 HOME',
    categoryId: categories[0].id,
    teamId: teams[1].id,
    seasonId: seasons[0].id,
    shirtType: 'HOME',
    price: 950000,
    status: 'ACTIVE',
  },
  {
    id: 'a4000000-0000-4000-8000-000000000004',
    name: 'P1_TEST_Real Madrid 2025/26 THIRD',
    categoryId: categories[0].id,
    teamId: teams[1].id,
    seasonId: seasons[1].id,
    shirtType: 'THIRD',
    price: 799000,
    status: 'ACTIVE',
  },
  {
    id: 'a4000000-0000-4000-8000-000000000005',
    name: 'P1_TEST_Vietnam 2026 HOME',
    categoryId: categories[1].id,
    teamId: teams[2].id,
    seasonId: seasons[2].id,
    shirtType: 'HOME',
    price: 750000,
    status: 'ACTIVE',
  },
  {
    id: 'a4000000-0000-4000-8000-000000000006',
    name: 'P1_TEST_Vietnam 2026 AWAY',
    categoryId: categories[1].id,
    teamId: teams[2].id,
    seasonId: seasons[2].id,
    shirtType: 'AWAY',
    price: 500000,
    status: 'INACTIVE',
  },
];

const variants = [
  {
    id: 'a5000000-0000-4000-8000-000000000001',
    productId: products[0].id,
    size: 'M',
    stockQuantity: 10,
    status: 'ACTIVE',
  },
  {
    id: 'a5000000-0000-4000-8000-000000000002',
    productId: products[0].id,
    size: 'L',
    stockQuantity: 0,
    status: 'INACTIVE',
  },
  {
    id: 'a5000000-0000-4000-8000-000000000003',
    productId: products[1].id,
    size: 'M',
    stockQuantity: 8,
    status: 'ACTIVE',
  },
  {
    id: 'a5000000-0000-4000-8000-000000000004',
    productId: products[1].id,
    size: 'L',
    stockQuantity: 5,
    status: 'ACTIVE',
  },
  {
    id: 'a5000000-0000-4000-8000-000000000005',
    productId: products[2].id,
    size: 'M',
    stockQuantity: 12,
    status: 'ACTIVE',
  },
  {
    id: 'a5000000-0000-4000-8000-000000000006',
    productId: products[2].id,
    size: 'L',
    stockQuantity: 7,
    status: 'ACTIVE',
  },
  {
    id: 'a5000000-0000-4000-8000-000000000007',
    productId: products[3].id,
    size: 'M',
    stockQuantity: 6,
    status: 'ACTIVE',
  },
  {
    id: 'a5000000-0000-4000-8000-000000000008',
    productId: products[3].id,
    size: 'L',
    stockQuantity: 4,
    status: 'ACTIVE',
  },
  {
    id: 'a5000000-0000-4000-8000-000000000009',
    productId: products[4].id,
    size: 'M',
    stockQuantity: 9,
    status: 'ACTIVE',
  },
  {
    id: 'a5000000-0000-4000-8000-000000000010',
    productId: products[4].id,
    size: 'L',
    stockQuantity: 3,
    status: 'ACTIVE',
  },
  {
    id: 'a5000000-0000-4000-8000-000000000011',
    productId: products[5].id,
    size: 'M',
    stockQuantity: 2,
    status: 'ACTIVE',
  },
  {
    id: 'a5000000-0000-4000-8000-000000000012',
    productId: products[5].id,
    size: 'L',
    stockQuantity: 1,
    status: 'ACTIVE',
  },
];

const images = products.map((product, index) => ({
  id: `a6000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
  productId: product.id,
  imageUrl: `https://placehold.co/600x800/png?text=P1_TEST_${index + 1}`,
  isPrimary: true,
  displayOrder: 0,
  embeddingStatus: 'PENDING',
}));

// ============================================================
// 3. PREFLIGHT VALIDATION
// ============================================================

function assertUnique(values, label) {
  if (new Set(values).size !== values.length) {
    throw new Error(`Duplicate values found in ${label}.`);
  }
}

function assertExpectedRecord(existing, expected, fields, label) {
  for (const item of existing) {
    const target = expected.get(item.id);

    if (!target) {
      throw new Error(`${label} ID conflicts with another record.`);
    }

    for (const field of fields) {
      if (target[field] !== item[field]) {
        throw new Error(
          `${label} ${field} conflicts with existing data.`
        );
      }
    }
  }
}

async function validateSeed(tx) {
  // Validate uniqueness inside the seed itself.
  for (const [label, items] of [
    ['Category IDs', categories],
    ['Category normalized names', categories],
    ['Team IDs', teams],
    ['Team normalized names', teams],
    ['Season IDs', seasons],
    ['Product IDs', products],
    ['Variant IDs', variants],
    ['Image IDs', images],
  ]) {
    const field = label.includes('normalized names')
      ? 'normalizedName'
      : 'id';

    assertUnique(
      items.map((item) => item[field]),
      label
    );
  }

  assertUnique(
    variants.map((item) => `${item.productId}:${item.size}`),
    'Product and Variant sizes'
  );

  // Verify inactive Category is exactly the expected E2E record.
  const inactiveCategory = await tx.category.findFirst({
    where: {
      id: inactiveCategoryId,
      status: 'INACTIVE',
      name: { startsWith: 'E2E_TEST_' },
    },
    select: { id: true },
  });

  if (!inactiveCategory) {
    throw new Error(
      'Expected inactive E2E Category was not found.'
    );
  }

  // Category ID and normalizedName.
  const existingCategories = await tx.category.findMany({
    where: {
      OR: [
        { id: { in: categories.map((item) => item.id) } },
        {
          normalizedName: {
            in: categories.map((item) => item.normalizedName),
          },
        },
      ],
    },
    select: { id: true, normalizedName: true },
  });

  assertExpectedRecord(
    existingCategories,
    new Map(categories.map((item) => [item.id, item])),
    ['normalizedName'],
    'Category'
  );

  // Team ID and normalizedName.
  const existingTeams = await tx.team.findMany({
    where: {
      OR: [
        { id: { in: teams.map((item) => item.id) } },
        {
          normalizedName: {
            in: teams.map((item) => item.normalizedName),
          },
        },
      ],
    },
    select: { id: true, normalizedName: true },
  });

  assertExpectedRecord(
    existingTeams,
    new Map(teams.map((item) => [item.id, item])),
    ['normalizedName'],
    'Team'
  );

  // Season IDs.
  const existingSeasons = await tx.season.findMany({
    where: { id: { in: seasons.map((item) => item.id) } },
    select: { id: true, name: true },
  });

  assertExpectedRecord(
    existingSeasons,
    new Map(seasons.map((item) => [item.id, item])),
    ['name'],
    'Season'
  );

  // Product IDs.
  const existingProducts = await tx.product.findMany({
    where: { id: { in: products.map((item) => item.id) } },
    select: { id: true, name: true },
  });

  assertExpectedRecord(
    existingProducts,
    new Map(products.map((item) => [item.id, item])),
    ['name'],
    'Product'
  );

  // Variant IDs and product/size unique constraints.
  const existingVariants = await tx.productVariant.findMany({
    where: {
      OR: [
        { id: { in: variants.map((item) => item.id) } },
        { productId: { in: products.map((item) => item.id) } },
      ],
    },
    select: { id: true, productId: true, size: true },
  });

  assertExpectedRecord(
    existingVariants,
    new Map(variants.map((item) => [item.id, item])),
    ['productId', 'size'],
    'ProductVariant'
  );

  // ProductImage IDs and ownership.
  const existingImages = await tx.productImage.findMany({
    where: {
      OR: [
        { id: { in: images.map((item) => item.id) } },
        { productId: { in: products.map((item) => item.id) } },
      ],
    },
    select: { id: true, productId: true },
  });

  assertExpectedRecord(
    existingImages,
    new Map(images.map((item) => [item.id, item])),
    ['productId'],
    'ProductImage'
  );
}

// ============================================================
// 4. SEED EXECUTION
// ============================================================

async function main() {
  // Validate before any writes.
  await validateSeed(prisma);

  console.log('P1 seed preflight checks passed.');

  // Use one transaction for all seed writes.
  await prisma.$transaction(async (tx) => {
    for (const item of categories) {
      await tx.category.upsert({
        where: { id: item.id },
        create: item,
        update: {
          name: item.name,
          normalizedName: item.normalizedName,
          status: item.status,
        },
      });
    }

    for (const item of teams) {
      await tx.team.upsert({
        where: { id: item.id },
        create: item,
        update: {
          name: item.name,
          normalizedName: item.normalizedName,
          status: item.status,
        },
      });
    }

    for (const item of seasons) {
      await tx.season.upsert({
        where: { id: item.id },
        create: item,
        update: {
          name: item.name,
          startYear: item.startYear,
          endYear: item.endYear,
          status: item.status,
        },
      });
    }

    for (const item of products) {
      await tx.product.upsert({
        where: { id: item.id },
        create: item,
        update: {
          name: item.name,
          categoryId: item.categoryId,
          teamId: item.teamId,
          seasonId: item.seasonId,
          shirtType: item.shirtType,
          price: item.price,
          status: item.status,
        },
      });
    }

    for (const item of variants) {
      await tx.productVariant.upsert({
        where: { id: item.id },
        create: item,
        update: {
          productId: item.productId,
          size: item.size,
          stockQuantity: item.stockQuantity,
          status: item.status,
        },
      });
    }

    for (const item of images) {
      await tx.productImage.upsert({
        where: { id: item.id },
        create: item,
        update: {
          productId: item.productId,
          imageUrl: item.imageUrl,
          isPrimary: item.isPrimary,
          displayOrder: item.displayOrder,
          embeddingStatus: item.embeddingStatus,
        },
      });
    }
  });

  console.log('P1 seed completed successfully.');
  console.log({
    categories: categories.length,
    teams: teams.length,
    seasons: seasons.length,
    products: products.length,
    variants: variants.length,
    images: images.length,
  });
}

// ============================================================
// 5. RUN AND CLEANUP
// ============================================================

try {
  await main();
} catch (error) {
  console.error('P1 seed failed.', safeErrorMetadata(error));
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
