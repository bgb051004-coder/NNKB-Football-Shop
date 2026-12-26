
import { Prisma } from '@prisma/client';

import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';
import { notificationEvents } from '../notifications/notification-events.service.js';

function normalizeKeyword(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

export function buildAdminProductConditions(query) {
  const conditions = [];

  if (query.status) {
    conditions.push(
      Prisma.sql`p.status = ${query.status}::product_status`
    );
  }

  if (query.categoryId) {
    conditions.push(
      Prisma.sql`p.category_id = ${query.categoryId}::uuid`
    );
  }

  if (query.teamId) {
    conditions.push(
      Prisma.sql`p.team_id = ${query.teamId}::uuid`
    );
  }

  if (query.seasonId) {
    conditions.push(
      Prisma.sql`p.season_id = ${query.seasonId}::uuid`
    );
  }

  if (query.shirtType) {
    conditions.push(
      Prisma.sql`p.shirt_type = ${query.shirtType}`
    );
  }

  if (query.keyword) {
    const keyword = normalizeKeyword(query.keyword);
    const pattern = `%${escapeLikePattern(keyword)}%`;

    const productCodePattern =
      `%${escapeLikePattern(query.keyword.toLowerCase().trim())}%`;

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

        OR lower(p.product_code)
          LIKE ${productCodePattern} ESCAPE '\\'

        OR EXISTS (
          SELECT 1
          FROM categories c
          WHERE c.id = p.category_id
            AND translate(
              regexp_replace(
                normalize(lower(c.name), NFD),
                U&'[\\0300-\\036F]',
                '',
                'g'
              ),
              'đ',
              'd'
            ) LIKE ${pattern} ESCAPE '\\'
        )

        OR EXISTS (
          SELECT 1
          FROM teams t
          WHERE t.id = p.team_id
            AND translate(
              regexp_replace(
                normalize(lower(t.name), NFD),
                U&'[\\0300-\\036F]',
                '',
                'g'
              ),
              U&'\\0111',
              'd'
            ) LIKE ${pattern} ESCAPE '\\'
        )

        OR EXISTS (
          SELECT 1
          FROM seasons s
          WHERE s.id = p.season_id
            AND translate(
              regexp_replace(
                normalize(lower(s.name), NFD),
                U&'[\\0300-\\036F]',
                '',
                'g'
              ),
              U&'\\0111',
              'd'
            ) LIKE ${pattern} ESCAPE '\\'
        )
      )
    `);
  }

  return conditions.length > 0
    ? Prisma.join(conditions, ' AND ')
    : Prisma.sql`TRUE`;
}

const sortColumns = {
  name: Prisma.raw('p.name'),
  productCode: Prisma.raw('p.product_code'),
  price: Prisma.raw('p.price'),
  createdAt: Prisma.raw('p.created_at'),
  updatedAt: Prisma.raw('p.updated_at'),
};

const adminProductSelect = {
  id: true,
  productCode: true,
  name: true,
  shirtType: true,
  price: true,
  status: true,
  createdAt: true,
  updatedAt: true,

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
      status: true,
    },
  },

  images: {
    where: {
      isPrimary: true,
    },
    select: {
      imageUrl: true,
    },
    orderBy: [
      { displayOrder: 'asc' },
      { id: 'asc' },
    ],
    take: 1,
  },
};

export async function listAdminProducts(query) {
  const where = buildAdminProductConditions(query);

  const offset = (query.page - 1) * query.limit;

  const sortColumn = sortColumns[query.sortBy];
  const sortOrder = Prisma.raw(query.sortOrder.toUpperCase());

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
  const ids = productIds.map((item) => item.id);

  const products = ids.length > 0
    ? await prisma.product.findMany({
        where: {
          id: {
            in: ids,
          },
        },
        select: adminProductSelect,
      })
    : [];

  const productsById = new Map(
    products.map((product) => [
      product.id,
      {
        id: product.id,
        productCode: product.productCode,
        name: product.name,

        category: product.category,
        team: product.team,
        season: product.season,

        shirtType: product.shirtType,
        price: product.price,
        status: product.status,

        primaryImageUrl:
          product.images[0]?.imageUrl ?? null,

        createdAt: product.createdAt,
        updatedAt: product.updatedAt,
      },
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
export async function getAdminProductById(productId) {
  const product = await prisma.product.findUnique({
    where: {
      id: productId,
    },

    select: {
      id: true,
      productCode: true,
      name: true,
      description: true,

      categoryId: true,
      teamId: true,
      seasonId: true,

      shirtType: true,
      price: true,
      status: true,
      createdAt: true,
      updatedAt: true,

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
        select: {
          id: true,
          size: true,
          stockQuantity: true,
          status: true,
        },
        orderBy: [
          { size: 'asc' },
          { id: 'asc' },
        ],
      },

      images: {
        select: {
          id: true,
          imageUrl: true,
          pendingImageUrl: true,
          pendingIsPrimary: true,
          isPrimary: true,
          displayOrder: true,
          embeddingStatus: true,

          embeddingHistories: {
            select: {
              startedAt: true,
              completedAt: true,
            },
            orderBy: {
              startedAt: 'desc',
            },
            take: 1,
          },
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

  const images = product.images.map((image) => {
    const {
      pendingImageUrl,
      pendingIsPrimary,
      embeddingHistories,
      ...imageData
    } = image;

    const latestHistory = embeddingHistories[0];

    return {
      ...imageData,

      pendingReplacement: pendingImageUrl !== null,
      pendingPrimary: pendingIsPrimary === true,

      ...(latestHistory
        ? {
            lastProcessedAt:
              latestHistory.completedAt ?? latestHistory.startedAt,
          }
        : {}),
    };
  });

  return {
    product: {
      id: product.id,
      productCode: product.productCode,
      name: product.name,
      description: product.description,

      categoryId: product.categoryId,
      teamId: product.teamId,
      seasonId: product.seasonId,

      category: product.category,
      team: product.team,
      season: product.season,

      shirtType: product.shirtType,
      price: product.price,
      status: product.status,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    },

    variants: product.variants,
    images,
  };
}
export async function updateProductMetadataInTransaction(tx, productId, data) {
  const existingProduct = await tx.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      categoryId: true,
      teamId: true,
      seasonId: true,
      shirtType: true,
      name: true,
    },
  });
  if (!existingProduct) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
  }

  const categoryId = data.categoryId ?? existingProduct.categoryId;
  const teamId = data.teamId ?? existingProduct.teamId;
  const seasonId = data.seasonId ?? existingProduct.seasonId;
  if (!seasonId) {
    throw new AppError(422, 'PRODUCT_SEASON_REQUIRED', 'Vui lòng gán mùa giải cho sản phẩm trước khi lưu.');
  }
  const shirtType = data.shirtType ?? existingProduct.shirtType;

  await tx.$queryRaw`SELECT id FROM categories WHERE id = ${categoryId}::uuid FOR SHARE`;
  await tx.$queryRaw`SELECT id FROM teams WHERE id = ${teamId}::uuid FOR SHARE`;
  await tx.$queryRaw`SELECT id FROM seasons WHERE id = ${seasonId}::uuid FOR SHARE`;

  const [category, team, season] = await Promise.all([
    tx.category.findUnique({ where: { id: categoryId }, select: { id: true, normalizedName: true, status: true } }),
    tx.team.findUnique({ where: { id: teamId }, select: { id: true, name: true, teamType: true, status: true } }),
    tx.season.findUnique({ where: { id: seasonId }, select: { id: true, name: true, seasonType: true, status: true } }),
  ]);

  if (!category || (data.categoryId !== undefined && category.status !== 'ACTIVE')) {
    throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Active category not found.');
  }
  if (!team || (data.teamId !== undefined && team.status !== 'ACTIVE')) {
    throw new AppError(404, 'TEAM_NOT_FOUND', 'Active team not found.');
  }
  if (!season || (data.seasonId !== undefined && season.status !== 'ACTIVE')) {
    throw new AppError(404, 'SEASON_NOT_FOUND', 'Active season not found.');
  }

  const expectedCategory = team.teamType === 'CLUB' ? 'clb' : 'dtqg';
  if (category.normalizedName !== expectedCategory) {
    throw new AppError(
      422,
      'PRODUCT_CATEGORY_TEAM_TYPE_MISMATCH',
      'Danh mục sản phẩm phải khớp với loại đội bóng (CLB hoặc ĐTQG).'
    );
  }
  if (season.seasonType !== team.teamType) {
    throw new AppError(
      422,
      'PRODUCT_SEASON_TEAM_TYPE_MISMATCH',
      'Loại mùa giải phải khớp với loại đội bóng.'
    );
  }

  const name = `${team.name} ${season.name} ${shirtType}`;
  try {
    const product = await tx.product.update({
      where: { id: productId },
      data: { ...data, name, seasonId },
      select: {
        id: true,
        productCode: true,
        name: true,
        description: true,
        categoryId: true,
        teamId: true,
        seasonId: true,
        category: { select: { id: true, name: true, status: true } },
        team: { select: { id: true, name: true, status: true, teamType: true } },
        season: { select: { id: true, name: true, seasonType: true, startYear: true, endYear: true, status: true } },
        shirtType: true,
        price: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return { product };
  } catch (error) {
    if (error?.code === 'P2002') {
      throw new AppError(409, 'PRODUCT_COMBINATION_EXISTS', 'Sản phẩm của đội bóng, mùa giải và loại áo này đã tồn tại.');
    }
    throw error;
  }
}

export async function updateAdminProduct(productId, data, adminId) {
  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM products WHERE id = ${productId}::uuid FOR UPDATE`;
    const existingProduct = await tx.product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        productCode: true,
        name: true,
        description: true,
        categoryId: true,
        teamId: true,
        seasonId: true,
        shirtType: true,
        price: true,
      },
    });
    if (!existingProduct) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
    }

    const admin = await tx.account.findFirst({
      where: { id: adminId, role: 'ADMIN', status: 'ACTIVE' },
      select: { id: true, fullName: true },
    });
    if (!admin) throw new AppError(403, 'ADMIN_ACCOUNT_INVALID', 'Active Admin account is required.');

    const changedFields = Object.keys(data).filter(
      (field) => existingProduct[field] !== data[field]
    );
    const updated = await updateProductMetadataInTransaction(tx, productId, data);

    return {
      ...updated,
      auditData: changedFields.length
        ? {
          actorAccountId: admin.id,
          actorNameSnapshot: admin.fullName,
          action: 'ADMIN_PRODUCT_UPDATED',
          entityType: 'PRODUCT',
          entityId: productId,
          entityLabelSnapshot: existingProduct.productCode,
          result: 'SUCCESS',
          oldData: Object.fromEntries(changedFields.map((field) => [field, existingProduct[field]])),
          newData: Object.fromEntries(changedFields.map((field) => [field, data[field]])),
        }
        : null,
    };
  });

  if (result.auditData) await notificationEvents.writeAuditLog(result.auditData);
  const { auditData, ...response } = result;
  return response;
}

export async function adjustAdminProductVariantStock(
  productId,
  variantId,
  stockQuantity,
  adminId
) {
  const result = await prisma.$transaction(async (tx) => {
    const lockedVariants = await tx.$queryRaw`
      SELECT
        v.stock_quantity AS "stockQuantity",
        v.size,
        p.product_code AS "productCode",
        p.name AS "productName"
      FROM product_variants v
      JOIN products p ON p.id = v.product_id
      WHERE v.id = ${variantId}::uuid
        AND v.product_id = ${productId}::uuid
      FOR UPDATE OF v
    `;

    if (lockedVariants.length === 0) {
      throw new AppError(
        404,
        'PRODUCT_VARIANT_NOT_FOUND',
        'Product variant not found for this product.'
      );
    }

    const admin = await tx.account.findFirst({
      where: { id: adminId, role: 'ADMIN', status: 'ACTIVE' },
      select: { id: true, fullName: true },
    });
    if (!admin) {
      throw new AppError(403, 'ADMIN_ACCOUNT_INVALID', 'Active Admin account is required.');
    }

    const variant = lockedVariants[0];
    const quantityBefore = variant.stockQuantity;
    const quantityChange = stockQuantity - quantityBefore;

    if (quantityChange === 0) {
      return { variantId, stockQuantity, quantityChange, stockEvent: null };
    }

    await tx.productVariant.update({
      where: { id: variantId },
      data: { stockQuantity },
    });

    const adjustment = await tx.inventoryAdjustment.create({
      data: {
        variantId,
        adminId,
        orderId: null,
        sourceType: 'MANUAL',
        quantityBefore,
        quantityAfter: stockQuantity,
      },
      select: { id: true },
    });

    return {
      variantId,
      stockQuantity,
      quantityChange,
      stockEvent: {
        adjustmentId: adjustment.id,
        auditData: {
          actorAccountId: admin.id,
          actorNameSnapshot: admin.fullName,
          action: 'ADMIN_INVENTORY_STOCK_ADJUSTED',
          entityType: 'PRODUCT_VARIANT',
          entityId: variantId,
          entityLabelSnapshot: `${variant.productCode} – ${variant.size}`,
          result: 'SUCCESS',
          oldData: { stockQuantity: quantityBefore },
          newData: { stockQuantity },
          metadata: { quantityChange, adjustmentId: adjustment.id, productId },
        },
        variantId,
        productId,
        productCode: variant.productCode,
        productName: variant.productName,
        size: variant.size,
        quantityBefore,
        quantityAfter: stockQuantity,
      },
    };
  });

  if (result.stockEvent) {
    await notificationEvents.writeAuditLog(result.stockEvent.auditData);

    const configuration = await prisma.systemConfiguration.findUnique({
      where: { configKey: 'low_stock_threshold' },
      select: { configValue: true },
    });
    const configuredThreshold = Number(configuration?.configValue ?? 5);
    const threshold = Number.isSafeInteger(configuredThreshold) && configuredThreshold >= 0
      ? configuredThreshold
      : 5;

    await notificationEvents.notifyInventoryThresholdCrossing({
      ...result.stockEvent,
      threshold,
    });
  }

  const { stockEvent, ...response } = result;
  return response;
}

export async function updateAdminProductStatus(productId, status, adminId) {
  const result = await prisma.$transaction(async (tx) => {
    const lockedProducts = await tx.$queryRaw`
      SELECT id, status::text AS status, product_code AS "productCode", name
      FROM products
      WHERE id = ${productId}::uuid
      FOR UPDATE
    `;

    if (lockedProducts.length === 0) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
    }

    const currentProduct = lockedProducts[0];
    if (currentProduct.status === status) {
      return {
        product: { id: productId, status: currentProduct.status },
        auditData: null,
      };
    }

    const admin = await tx.account.findFirst({
      where: { id: adminId, role: 'ADMIN', status: 'ACTIVE' },
      select: { id: true, fullName: true },
    });
    if (!admin) throw new AppError(403, 'ADMIN_ACCOUNT_INVALID', 'Active Admin account is required.');

    const product = await tx.product.update({
      where: { id: productId },
      data: { status },
      select: { id: true, status: true },
    });

    return {
      product,
      auditData: {
        actorAccountId: admin.id,
        actorNameSnapshot: admin.fullName,
        action: 'ADMIN_PRODUCT_STATUS_UPDATED',
        entityType: 'PRODUCT',
        entityId: productId,
        entityLabelSnapshot: currentProduct.productCode,
        result: 'SUCCESS',
        oldData: { status: currentProduct.status },
        newData: { status },
      },
    };
  });

  if (result.auditData) await notificationEvents.writeAuditLog(result.auditData);
  return { product: result.product };
}

export async function updateAdminProductVariantStatus(
  productId,
  variantId,
  status,
  adminId
) {
  const result = await prisma.$transaction(async (tx) => {
    const lockedProducts = await tx.$queryRaw`
      SELECT status::text AS status, product_code AS "productCode"
      FROM products
      WHERE id = ${productId}::uuid
      FOR UPDATE
    `;

    if (lockedProducts.length === 0) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
    }

    const lockedVariants = await tx.$queryRaw`
      SELECT status::text AS status, size, stock_quantity AS "stockQuantity"
      FROM product_variants
      WHERE id = ${variantId}::uuid
        AND product_id = ${productId}::uuid
      FOR UPDATE
    `;

    if (lockedVariants.length === 0) {
      throw new AppError(
        404,
        'PRODUCT_VARIANT_NOT_FOUND',
        'Product variant not found for this product.'
      );
    }

    const currentVariant = lockedVariants[0];
    if (currentVariant.status === status) {
      return {
        variant: {
          id: variantId,
          status: currentVariant.status,
          stockQuantity: currentVariant.stockQuantity,
        },
        auditData: null,
      };
    }

    if (status === 'ACTIVE' && lockedProducts[0].status === 'INACTIVE') {
      throw new AppError(
        409,
        'PRODUCT_INACTIVE',
        'A variant cannot be activated while its product is inactive.'
      );
    }

    const admin = await tx.account.findFirst({
      where: { id: adminId, role: 'ADMIN', status: 'ACTIVE' },
      select: { id: true, fullName: true },
    });
    if (!admin) throw new AppError(403, 'ADMIN_ACCOUNT_INVALID', 'Active Admin account is required.');

    const variant = await tx.productVariant.update({
      where: { id: variantId },
      data: { status },
      select: { id: true, status: true, stockQuantity: true },
    });

    return {
      variant,
      auditData: {
        actorAccountId: admin.id,
        actorNameSnapshot: admin.fullName,
        action: 'ADMIN_PRODUCT_VARIANT_STATUS_UPDATED',
        entityType: 'PRODUCT_VARIANT',
        entityId: variantId,
        entityLabelSnapshot: `${lockedProducts[0].productCode} – ${currentVariant.size}`,
        result: 'SUCCESS',
        oldData: { status: currentVariant.status },
        newData: { status },
      },
    };
  });

  if (result.auditData) await notificationEvents.writeAuditLog(result.auditData);
  return { variant: result.variant };
}


export async function bulkDeleteAdminProducts(productIds, adminId) {
  const admin = await prisma.account.findFirst({
    where: { id: adminId, role: 'ADMIN', status: 'ACTIVE' },
    select: { id: true, fullName: true },
  });
  if (!admin) {
    throw new AppError(403, 'ADMIN_ACCOUNT_INVALID', 'Active Admin account is required.');
  }

  const deleted = [];
  const failed = [];

  for (const productId of productIds) {
    try {
      const deletion = await prisma.$transaction(async (tx) => {
        const locked = await tx.$queryRaw`
          SELECT id FROM products WHERE id = ${productId}::uuid FOR UPDATE
        `;
        if (locked.length === 0) {
          throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
        }

        // Avoid Prisma's adapter-pg relation fan-out on a single interactive-transaction
        // connection: issue each relation lookup sequentially instead of selecting
        // three Product relations in one query.
        const product = await tx.product.findUnique({
          where: { id: productId },
          select: {
            id: true,
            productCode: true,
            name: true,
          },
        });

        if (!product) {
          throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
        }

        const inventoryAdjustment = await tx.inventoryAdjustment.findFirst({
          where: {
            variant: {
              is: { productId },
            },
          },
          select: { id: true },
        });

        const orderItem = await tx.orderItem.findFirst({
          where: { productId },
          select: { id: true },
        });

        const images = await tx.productImage.findMany({
          where: { productId },
          select: {
            id: true,
            imageUrl: true,
            pendingImageUrl: true,
          },
        });

        if (orderItem) {
          throw new AppError(
            409,
            'PRODUCT_HAS_ORDER_HISTORY',
            'Product cannot be hard-deleted because it has OrderItem history.'
          );
        }
        if (inventoryAdjustment) {
          throw new AppError(
            409,
            'PRODUCT_HAS_INVENTORY_HISTORY',
            'Product cannot be hard-deleted because one or more variants have inventory adjustments.'
          );
        }

        await tx.$executeRaw`
          DELETE FROM cart_items
          WHERE variant_id IN (
            SELECT id FROM product_variants WHERE product_id = ${productId}::uuid
          )
        `;
        await tx.product.delete({ where: { id: productId } });

        return {
          productId,
          productCode: product.productCode,
          name: product.name,
          images,
        };
      });

      deleted.push({
        productId: deletion.productId,
        productCode: deletion.productCode,
      });

      if (deletion.images.length > 0) {
        try {
          const { cleanupDeletedProductImages } = await import(
            '../../services/product-image-embedding.runtime.js'
          );
          await cleanupDeletedProductImages(
            deletion.images.map((image) => ({
              productImageId: image.id,
              imageUrl: image.imageUrl,
              pendingImageUrl: image.pendingImageUrl,
            }))
          );
        } catch (error) {
          console.error('Deleted Product image storage cleanup failed.', {
            productId,
            errorName: error?.name ?? 'Error',
          });
        }
      }
    } catch (error) {
      const isKnownBusinessError = error?.name === 'AppError';
      const isForeignKeyConflict = error?.code === 'P2003';
      failed.push({
        productId,
        errorCode: isForeignKeyConflict
          ? 'PRODUCT_REFERENCED'
          : isKnownBusinessError
            ? error.code
            : 'UNEXPECTED_ERROR',
        message: isKnownBusinessError
          ? error.message
          : isForeignKeyConflict
            ? 'Product is still referenced by order or inventory records and cannot be deleted.'
            : 'Product could not be deleted due to a server-side error.',
      });
    }
  }

  await notificationEvents.writeAuditLog({
    actorAccountId: admin.id,
    actorNameSnapshot: admin.fullName,
    action: 'ADMIN_PRODUCTS_BULK_DELETED',
    entityType: 'PRODUCT',
    entityId: null,
    entityLabelSnapshot: `Bulk delete (${productIds.length})`,
    result: failed.length > 0 ? 'FAILURE' : 'SUCCESS',
    oldData: {
      requestedProductIds: productIds,
      deleted,
      failed,
    },
    newData: {
      requestedCount: productIds.length,
      deletedCount: deleted.length,
      failedCount: failed.length,
    },
  });

  return {
    deleted,
    failed,
    summary: {
      requestedCount: productIds.length,
      deletedCount: deleted.length,
      failedCount: failed.length,
    },
  };
}


async function duplicateProductImageFiles(sourceImages) {
  const imageStorage = await import('../../services/image-storage.service.js');
  const stagedKeys = [];
  const finalized = [];

  try {
    for (const sourceImage of sourceImages) {
      const sourceKey = imageStorage.getProductImageStorageKey(sourceImage.imageUrl);
      const stored = await imageStorage.readStoredImage(sourceKey);
      const extension = stored.filename.split('.').pop().toLowerCase();
      const stagingKey = await imageStorage.saveStagedImage(stored.buffer, extension);
      stagedKeys.push(stagingKey);
      const storageKey = await imageStorage.finalizeStagedImage(stagingKey);
      stagedKeys.splice(stagedKeys.indexOf(stagingKey), 1);
      finalized.push({
        imageUrl: imageStorage.getImagePublicUrl(storageKey),
        isPrimary: sourceImage.isPrimary,
        displayOrder: sourceImage.displayOrder,
        storageKey,
      });
    }
    return { finalized, stagedKeys };
  } catch (error) {
    for (const key of [...stagedKeys, ...finalized.map((image) => image.storageKey)]) {
      try {
        if (key.startsWith('.staging/')) await imageStorage.deleteStagedImage(key);
        else await imageStorage.deleteStoredImage(key);
      } catch (cleanupError) {
        console.error('Failed to clean Product Copy image files.', {
          errorName: cleanupError?.name ?? 'Error',
        });
      }
    }
    throw error;
  }
}

async function cleanupCopiedImageFiles(finalized, stagedKeys = []) {
  const imageStorage = await import('../../services/image-storage.service.js');
  const keys = [...stagedKeys, ...finalized.map((image) => image.storageKey)];
  const results = await Promise.allSettled(keys.map((key) => (
    key.startsWith('.staging/')
      ? imageStorage.deleteStagedImage(key)
      : imageStorage.deleteStoredImage(key)
  )));
  const failures = results.filter((result) => result.status === 'rejected');
  if (failures.length) {
    console.error('Product Copy image cleanup failed.', {
      failureCount: failures.length,
    });
  }
}

async function createCopiedProduct(tx, sourceProductId, copiedImages) {
  const source = await tx.product.findUnique({
    where: { id: sourceProductId },
    select: {
      id: true, name: true, description: true, categoryId: true, teamId: true,
      seasonId: true, shirtType: true, price: true,
      variants: { select: { size: true }, orderBy: [{ size: 'asc' }, { id: 'asc' }] },
      images: {
        select: { id: true, imageUrl: true, isPrimary: true, displayOrder: true },
        orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
      },
    },
  });
  if (!source) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
  }
  if (!source.seasonId) {
    throw new AppError(422, 'PRODUCT_SEASON_REQUIRED', 'Vui lòng gán mùa giải cho sản phẩm trước khi sao chép.');
  }

  if (
    source.images.length !== copiedImages.length
    || source.images.some((image, index) => (
      image.id !== copiedImages[index].sourceImageId
      || image.imageUrl !== copiedImages[index].sourceImageUrl
    ))
  ) {
    throw new AppError(
      409,
      'PRODUCT_IMAGES_CHANGED',
      'Product images changed while the copy was being prepared. Please retry.'
    );
  }

  const copiedName = `${source.name.slice(0, 200 - '_COPY'.length)}_COPY`;

  const product = await tx.product.create({
    data: {
      name: copiedName,
      description: source.description,
      categoryId: source.categoryId,
      teamId: source.teamId,
      seasonId: source.seasonId,
      shirtType: source.shirtType,
      price: source.price,
      status: 'INACTIVE',
      variants: {
        create: source.variants.map((variant) => ({
          size: variant.size,
          stockQuantity: 0,
          status: 'INACTIVE',
        })),
      },
      images: {
        create: copiedImages.map((image) => ({
          imageUrl: image.imageUrl,
          isPrimary: image.isPrimary,
          displayOrder: image.displayOrder,
          embeddingStatus: 'PENDING',
        })),
      },
    },
    select: {
      id: true, productCode: true, name: true, status: true,
      variants: { select: { id: true, size: true, stockQuantity: true, status: true } },
      images: {
        select: {
          id: true,
          imageUrl: true,
          isPrimary: true,
          displayOrder: true,
          embeddingStatus: true,
        },
      },
    },
  });
  return { sourceProductId, product };
}

async function performProductCopy(sourceProductId, admin, { writeAuditLog = true } = {}) {
  const sourceSnapshot = await prisma.product.findUnique({
    where: { id: sourceProductId },
    select: {
      images: {
        select: { id: true, imageUrl: true, isPrimary: true, displayOrder: true },
        orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
      },
    },
  });
  if (!sourceSnapshot) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
  }
  if (sourceSnapshot.images.length === 0) {
    throw new AppError(409, 'PRODUCT_REQUIRES_IMAGE', 'A product must have at least one image before it can be copied.');
  }

  const { finalized, stagedKeys } = await duplicateProductImageFiles(sourceSnapshot.images);
  const copiedImages = finalized.map((image, index) => ({
    sourceImageId: sourceSnapshot.images[index].id,
    sourceImageUrl: sourceSnapshot.images[index].imageUrl,
    imageUrl: image.imageUrl,
    isPrimary: image.isPrimary,
    displayOrder: image.displayOrder,
    storageKey: image.storageKey,
  }));
  let committed = false;

  try {
    const result = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM products WHERE id = ${sourceProductId}::uuid FOR UPDATE`;
      const copied = await createCopiedProduct(tx, sourceProductId, copiedImages);
      return copied;
    });
    committed = true;

    if (writeAuditLog) {
      await notificationEvents.writeAuditLog({
        actorAccountId: admin.id,
        actorNameSnapshot: admin.fullName,
        action: 'ADMIN_PRODUCT_COPIED',
        entityType: 'PRODUCT',
        entityId: result.product.id,
        entityLabelSnapshot: result.product.name,
        result: 'SUCCESS',
        oldData: { sourceProductId },
        newData: {
          productCode: result.product.productCode,
          status: result.product.status,
          variantCount: result.product.variants.length,
          imageCount: result.product.images.length,
        },
      });
    }

    const { startNewImageEmbedding } = await import(
      '../../services/product-image-embedding.runtime.js'
    );
    const schedulingErrors = [];
    for (const image of result.product.images) {
      try {
        await startNewImageEmbedding({
          productImageId: image.id,
          triggeredByAdminId: admin.id,
        });
      } catch (error) {
        schedulingErrors.push(error);
        console.error('Copied Product image embedding did not start.', {
          productImageId: image.id,
          errorName: error?.name ?? 'Error',
        });
      }
    }
    return {
      ...result,
      embeddingScheduling: schedulingErrors.length ? 'PARTIAL_FAILURE' : 'SCHEDULED',
    };
  } catch (error) {
    if (!committed) await cleanupCopiedImageFiles(finalized, stagedKeys);
    if (error?.code === 'P2002') {
      throw new AppError(409, 'PRODUCT_COMBINATION_EXISTS', 'Không thể sao chép vì tổ hợp đội bóng + mùa giải + loại áo đã có sản phẩm.');
    }
    throw error;
  }
}

export async function copyAdminProduct(productId, adminId) {
  const admin = await prisma.account.findFirst({
    where: { id: adminId, role: 'ADMIN', status: 'ACTIVE' },
    select: { id: true, fullName: true },
  });
  if (!admin) throw new AppError(403, 'ADMIN_ACCOUNT_INVALID', 'Active Admin account is required.');
  return performProductCopy(productId, admin);
}

export async function bulkCopyAdminProducts(productIds, adminId) {
  const admin = await prisma.account.findFirst({
    where: { id: adminId, role: 'ADMIN', status: 'ACTIVE' },
    select: { id: true, fullName: true },
  });
  if (!admin) throw new AppError(403, 'ADMIN_ACCOUNT_INVALID', 'Active Admin account is required.');

  const copied = [];
  const failed = [];
  for (const sourceProductId of productIds) {
    try {
      const item = await performProductCopy(sourceProductId, admin, { writeAuditLog: false });
      copied.push({
        sourceProductId,
        productId: item.product.id,
        productCode: item.product.productCode,
        embeddingScheduling: item.embeddingScheduling,
      });
    } catch (error) {
      failed.push({
        sourceProductId,
        errorCode: error?.name === 'AppError' ? error.code : 'UNEXPECTED_ERROR',
        message: error?.name === 'AppError' ? error.message : 'Product could not be copied.',
      });
    }
  }

  await notificationEvents.writeAuditLog({
    actorAccountId: admin.id,
    actorNameSnapshot: admin.fullName,
    action: 'ADMIN_PRODUCTS_BULK_COPIED',
    entityType: 'PRODUCT',
    entityLabelSnapshot: `Bulk copy (${productIds.length})`,
    result: failed.length ? 'FAILURE' : 'SUCCESS',
    oldData: { requestedProductIds: productIds, failed },
    newData: {
      copied,
      requestedCount: productIds.length,
      copiedCount: copied.length,
      failedCount: failed.length,
    },
  });

  return {
    copied,
    failed,
    summary: { requestedCount: productIds.length, copiedCount: copied.length, failedCount: failed.length },
  };
}


export async function createAdminProductVariant(productId, size, adminId) {
  const normalizedSize = size.trim().toUpperCase();
  const result = await prisma.$transaction(async (tx) => {
    const products = await tx.$queryRaw`SELECT id, product_code AS "productCode" FROM products WHERE id = ${productId}::uuid FOR UPDATE`;
    if (!products.length) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
    if (await tx.productVariant.count({ where: { productId } }) >= 5) throw new AppError(409, 'PRODUCT_VARIANT_LIMIT_REACHED', 'A product can have at most 5 sizes.');
    if (await tx.productVariant.findFirst({ where: { productId, size: normalizedSize }, select: { id: true } })) throw new AppError(409, 'PRODUCT_VARIANT_SIZE_EXISTS', 'This size already exists for the product.');
    const admin = await tx.account.findFirst({ where: { id: adminId, role: 'ADMIN', status: 'ACTIVE' }, select: { id: true, fullName: true } });
    if (!admin) throw new AppError(403, 'ADMIN_ACCOUNT_INVALID', 'Active Admin account is required.');
    const variant = await tx.productVariant.create({ data: { productId, size: normalizedSize, stockQuantity: 0, status: 'ACTIVE' }, select: { id: true, size: true, stockQuantity: true, status: true } });
    return { variant, auditData: { actorAccountId: admin.id, actorNameSnapshot: admin.fullName, action: 'ADMIN_PRODUCT_VARIANT_CREATED', entityType: 'PRODUCT_VARIANT', entityId: variant.id, entityLabelSnapshot: `${products[0].productCode} – ${normalizedSize}`, result: 'SUCCESS', newData: { size: normalizedSize, stockQuantity: 0, status: 'ACTIVE' } } };
  });
  await notificationEvents.writeAuditLog(result.auditData);
  return { variant: result.variant };
}

export async function deleteAdminProductVariant(productId, variantId, adminId) {
  const result = await prisma.$transaction(async (tx) => {
    const products = await tx.$queryRaw`SELECT id, product_code AS "productCode" FROM products WHERE id = ${productId}::uuid FOR UPDATE`;
    if (!products.length) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
    const variants = await tx.$queryRaw`SELECT id, size, stock_quantity AS "stockQuantity", status::text AS status FROM product_variants WHERE id = ${variantId}::uuid AND product_id = ${productId}::uuid FOR UPDATE`;
    if (!variants.length) throw new AppError(404, 'PRODUCT_VARIANT_NOT_FOUND', 'Product variant not found for this product.');
    const variant = variants[0];
    if (await tx.productVariant.count({ where: { productId } }) <= 1) throw new AppError(409, 'PRODUCT_VARIANT_REQUIRED', 'A product must retain at least one variant.');
    if (variant.stockQuantity !== 0) throw new AppError(409, 'PRODUCT_VARIANT_STOCK_NOT_ZERO', 'Set variant stock to zero before deleting it.');
    const [orders, carts, adjustments] = await Promise.all([tx.orderItem.count({ where: { variantId } }), tx.cartItem.count({ where: { variantId } }), tx.inventoryAdjustment.count({ where: { variantId } })]);
    if (orders || carts || adjustments) throw new AppError(409, 'PRODUCT_VARIANT_IN_USE', 'This variant has order, cart, or inventory history and cannot be deleted. Deactivate it instead.');
    const admin = await tx.account.findFirst({ where: { id: adminId, role: 'ADMIN', status: 'ACTIVE' }, select: { id: true, fullName: true } });
    if (!admin) throw new AppError(403, 'ADMIN_ACCOUNT_INVALID', 'Active Admin account is required.');
    await tx.productVariant.delete({ where: { id: variantId } });
    return { variantId, auditData: { actorAccountId: admin.id, actorNameSnapshot: admin.fullName, action: 'ADMIN_PRODUCT_VARIANT_DELETED', entityType: 'PRODUCT_VARIANT', entityId: variantId, entityLabelSnapshot: `${products[0].productCode} – ${variant.size}`, result: 'SUCCESS', oldData: { size: variant.size, stockQuantity: variant.stockQuantity, status: variant.status } } };
  });
  await notificationEvents.writeAuditLog(result.auditData);
  return { variantId: result.variantId, deleted: true };
}
