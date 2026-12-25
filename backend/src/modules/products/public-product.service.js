
import { Prisma } from '@prisma/client';

import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';
import { toPublicTryOn } from './product-try-on.js';
import { escapeLikePattern, normalizeKeyword } from '../../utils/search-text.js';

const RELATED_LIMIT = 4;

export const productSelect = {
  id: true,
  productCode: true,
  name: true,
  description: true,
  shirtType: true,
  price: true,
  createdAt: true,
  tryOnImageUrl: true,
  tryOnAnchors: true,
  tryOnEnabled: true,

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

// Product name without Vietnamese diacritics, matching normalizeKeyword().
const normalizedNameSql = Prisma.sql`
  translate(
    regexp_replace(
      normalize(lower(p.name), NFD),
      U&'[\\0300-\\036F]',
      '',
      'g'
    ),
    'đ',
    'd'
  )
`;

const inStockSql = Prisma.sql`
  EXISTS (
    SELECT 1
    FROM product_variants v
    WHERE v.product_id = p.id
      AND v.status = 'ACTIVE'
      AND v.stock_quantity > 0
  )
`;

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
        ${normalizedNameSql} LIKE ${pattern} ESCAPE '\\'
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

  if (query.tryOn) conditions.push(Prisma.sql`p.try_on_enabled`);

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

export function sanitizeProduct(product) {
  const primaryImage =
    product.images.find((image) => image.isPrimary) ?? null;

  const { tryOnImageUrl: _url, tryOnAnchors: _anchors, tryOnEnabled: _enabled, ...publicFields } = product;

  return {
    ...publicFields,
    tryOn: toPublicTryOn(product),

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

// Loads list-style products and keeps the order of the given IDs.
async function loadProductsInOrder(ids) {
  if (!ids.length) return [];

  const products = await prisma.product.findMany({
    where: { id: { in: ids } },
    select: productSelect,
  });
  const productsById = new Map(
    products.map((product) => [product.id, sanitizeProduct(product)])
  );

  return ids.map((id) => productsById.get(id)).filter(Boolean);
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
  const items = await loadProductsInOrder(
    productIds.map((product) => product.id)
  );

  return {
    items,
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

export async function suggestPublicProducts({ q, limit }) {
  const where = buildProductConditions({ keyword: q });
  const prefixPattern = `${escapeLikePattern(normalizeKeyword(q))}%`;

  // All variants share the product price, so it is also the lowest price.
  return prisma.$queryRaw`
    SELECT
      p.id,
      p.name,
      p.price AS "minPrice",
      (
        SELECT i.image_url
        FROM product_images i
        WHERE i.product_id = p.id AND i.is_primary
        ORDER BY i.display_order ASC, i.id ASC
        LIMIT 1
      ) AS "imageUrl"
    FROM products p
    WHERE ${where}
    ORDER BY
      (${normalizedNameSql} LIKE ${prefixPattern} ESCAPE '\\') DESC,
      p.name ASC,
      p.id ASC
    LIMIT ${limit}
  `;
}

export async function listRelatedProducts(productId) {
  const product = await prisma.product.findFirst({
    where: { id: productId, status: 'ACTIVE' },
    select: { teamId: true, seasonId: true },
  });

  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
  }

  const boughtTogether = await prisma.$queryRaw`
    SELECT p.id
    FROM order_items base
    JOIN orders o ON o.id = base.order_id
      AND o.status NOT IN ('CANCELLED', 'REJECTED')
    JOIN order_items other ON other.order_id = base.order_id
      AND other.product_id <> base.product_id
    JOIN products p ON p.id = other.product_id
      AND p.status = 'ACTIVE'
    WHERE base.product_id = ${productId}::uuid
      AND ${inStockSql}
    GROUP BY p.id
    ORDER BY COUNT(DISTINCT base.order_id) DESC, p.id ASC
    LIMIT ${RELATED_LIMIT}
  `;
  const ids = boughtTogether.map((row) => row.id);

  if (ids.length < RELATED_LIMIT) {
    const similar = await prisma.$queryRaw`
      SELECT p.id
      FROM products p
      WHERE p.status = 'ACTIVE'
        AND p.id <> ALL(${[productId, ...ids]}::uuid[])
        AND (
          p.team_id = ${product.teamId}::uuid
          OR p.season_id = ${product.seasonId}::uuid
        )
        AND ${inStockSql}
      ORDER BY
        (p.team_id = ${product.teamId}::uuid) DESC,
        p.created_at DESC,
        p.id ASC
      LIMIT ${RELATED_LIMIT - ids.length}
    `;
    ids.push(...similar.map((row) => row.id));
  }

  return loadProductsInOrder(ids);
}
