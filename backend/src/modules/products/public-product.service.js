
import { Prisma } from '@prisma/client';

import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';

const productSelect = {
  id: true,
  productCode: true,
  name: true,
  description: true,
  shirtType: true,
  price: true,
  createdAt: true,

  category: {
    select: {
      id: true,
      name: true,
      status: true,
    },
  },

  team: {
    select: {
      id: true,
      name: true,
      status: true,
    },
  },

  season: {
    select: {
      id: true,
      name: true,
      startYear: true,
      endYear: true,
      status: true,
    },
  },

  variants: {
    where: { status: 'ACTIVE' },
    select: {
      id: true,
      size: true,
    },
    orderBy: { size: 'asc' },
  },

  images: {
    where: { isPrimary: true },
    select: {
      id: true,
      imageUrl: true,
      isPrimary: true,
      displayOrder: true,
    },
    orderBy: [
      { displayOrder: 'asc' },
      { id: 'asc' },
    ],
    take: 1,
  },
};

function normalizeKeyword(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

// Treat SQL LIKE special characters as literal characters.
function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

function buildProductConditions(query) {
  const conditions = [
    Prisma.sql`p.status = 'ACTIVE'`,
  ];

  if (query.keyword) {
    const keyword = normalizeKeyword(query.keyword);
    const pattern = `%${escapeLikePattern(keyword)}%`;

    const productCodeKeyword = query.keyword
      .toLowerCase()
      .trim();

    const productCodePattern =
      `%${escapeLikePattern(productCodeKeyword)}%`;

    conditions.push(Prisma.sql`
      (
        translate(
          regexp_replace(
            normalize(lower(p.name), NFD),
            U&'[\\0300-\\036F]',
            '',
            'g'
          ),
          'đ',
          'd'
        ) LIKE ${pattern} ESCAPE '\\'
        OR lower(p.product_code) LIKE ${productCodePattern} ESCAPE '\\'
      )
    `);
  }

  if (query.categoryId) {
    conditions.push(Prisma.sql`
      EXISTS (
        SELECT 1
        FROM categories c
        WHERE c.id = p.category_id
          AND c.id = ${query.categoryId}::uuid
          AND c.status = 'ACTIVE'
      )
    `);
  }

  if (query.teamId) {
    conditions.push(Prisma.sql`
      EXISTS (
        SELECT 1
        FROM teams t
        WHERE t.id = p.team_id
          AND t.id = ${query.teamId}::uuid
          AND t.status = 'ACTIVE'
      )
    `);
  }

  if (query.seasonId) {
    conditions.push(Prisma.sql`
      EXISTS (
        SELECT 1
        FROM seasons s
        WHERE s.id = p.season_id
          AND s.id = ${query.seasonId}::uuid
          AND s.status = 'ACTIVE'
      )
    `);
  }

  if (query.shirtType) {
    conditions.push(
      Prisma.sql`p.shirt_type = ${query.shirtType}`
    );
  }

  if (query.minPrice !== undefined) {
    conditions.push(
      Prisma.sql`p.price >= ${query.minPrice}`
    );
  }

  if (query.maxPrice !== undefined) {
    conditions.push(
      Prisma.sql`p.price <= ${query.maxPrice}`
    );
  }

  return Prisma.join(conditions, ' AND ');
}

function sanitizeProduct(product) {
  const primaryImage =
    product.images.find((image) => image.isPrimary) ?? null;

  return {
    ...product,

    category: product.category?.status === 'ACTIVE'
      ? {
          id: product.category.id,
          name: product.category.name,
        }
      : null,

    team: product.team?.status === 'ACTIVE'
      ? {
          id: product.team.id,
          name: product.team.name,
        }
      : null,

    season: product.season?.status === 'ACTIVE'
      ? {
          id: product.season.id,
          name: product.season.name,
          startYear: product.season.startYear,
          endYear: product.season.endYear,
        }
      : null,

    primaryImage,

    images: undefined,
  };
}

export async function listPublicProducts(query) {
  const where = buildProductConditions(query);

  const sortColumns = {
    name: Prisma.raw('p.name'),
    price: Prisma.raw('p.price'),
    createdAt: Prisma.raw('p.created_at'),
  };

  const sortColumn = sortColumns[query.sortBy];
  const sortOrder = Prisma.raw(query.sortOrder.toUpperCase());

  const offset = (query.page - 1) * query.limit;

  const [countResult, productIds] = await Promise.all([
    prisma.$queryRaw`
      SELECT COUNT(*)::int AS "totalItems"
      FROM products p
      WHERE ${where}
    `,

    prisma.$queryRaw`
      SELECT p.id
      FROM products p
      WHERE ${where}
      ORDER BY ${sortColumn} ${sortOrder}, p.id ASC
      LIMIT ${query.limit}
      OFFSET ${offset}
    `,
  ]);

  const totalItems = countResult[0].totalItems;
  const ids = productIds.map((product) => product.id);

  const products = ids.length
    ? await prisma.product.findMany({
        where: { id: { in: ids } },
        select: productSelect,
      })
    : [];

  const productsById = new Map(
    products.map((product) => [
      product.id,
      sanitizeProduct(product),
    ])
  );

  return {
    items: ids.map((id) => productsById.get(id)),
    pagination: {
      page: query.page,
      limit: query.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / query.limit),
    },
  };
}

export async function getPublicProductById(productId) {
  const product = await prisma.product.findFirst({
    where: {
      id: productId,
      status: 'ACTIVE',
    },
    select: {
      ...productSelect,

      images: {
        select: {
          id: true,
          imageUrl: true,
          isPrimary: true,
          displayOrder: true,
        },
        orderBy: [
          { displayOrder: 'asc' },
          { id: 'asc' },
        ],
      },
    },
  });

  if (!product) {
    throw new AppError(
      404,
      'PRODUCT_NOT_FOUND',
      'Product not found.'
    );
  }

  const sanitized = sanitizeProduct(product);

  return {
    ...sanitized,
    images: product.images,
  };
}
