import { Prisma } from '@prisma/client';
import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';
import { notificationEvents } from '../notifications/notification-events.service.js';
import { parseProductImportFile } from './product-data-format.js';
import { adminProductImportRecordSchema } from './admin-product-import.validation.js';
import { buildAdminProductConditions } from './admin-product.service.js';
import { buildProductExportRecords } from './product-data-format.js';

function validationMessage(error) {
  if (error instanceof AppError) return error.message;
  if (error?.code === 'P2002') return 'Sản phẩm của đội bóng, mùa giải và loại áo này đã tồn tại.';
  if (error?.issues) {
    return error.issues.map((issue) => `${issue.path.join('.') || 'record'}: ${issue.message}`).join('; ');
  }
  return 'Record could not be imported. Check catalog references and required fields.';
}

async function importOneProduct(record, admin) {
  const parsed = adminProductImportRecordSchema.safeParse(record);
  if (!parsed.success) throw parsed.error;
  const data = parsed.data;

  const product = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM categories WHERE id = ${data.categoryId}::uuid FOR SHARE`;
    await tx.$queryRaw`SELECT id FROM teams WHERE id = ${data.teamId}::uuid FOR SHARE`;
    await tx.$queryRaw`SELECT id FROM seasons WHERE id = ${data.seasonId}::uuid FOR SHARE`;
    const [category, team, season] = await Promise.all([
      tx.category.findFirst({
        where: { id: data.categoryId, status: 'ACTIVE' },
        select: { id: true, normalizedName: true },
      }),
      tx.team.findFirst({
        where: { id: data.teamId, status: 'ACTIVE' },
        select: { id: true, name: true, teamType: true },
      }),
      tx.season.findFirst({
        where: { id: data.seasonId, status: 'ACTIVE' },
        select: { id: true, name: true, seasonType: true },
      }),
    ]);
    if (!category) throw new AppError(422, 'IMPORT_CATEGORY_INVALID', 'categoryId must reference an ACTIVE Category.');
    if (!team) throw new AppError(422, 'IMPORT_TEAM_INVALID', 'teamId must reference an ACTIVE Team.');
    if (!season) throw new AppError(422, 'IMPORT_SEASON_INVALID', 'seasonId must reference an ACTIVE Season.');
    if (category.normalizedName !== (team.teamType === 'CLUB' ? 'clb' : 'dtqg')) {
      throw new AppError(422, 'IMPORT_CATEGORY_TEAM_TYPE_MISMATCH', 'Category must match the selected team type.');
    }
    if (season.seasonType !== team.teamType) {
      throw new AppError(422, 'IMPORT_SEASON_TEAM_TYPE_MISMATCH', 'Season type must match the selected team type.');
    }

    const generatedName = `${team.name} ${season.name} ${data.shirtType}`;
    const product = await tx.product.create({
      data: {
        name: generatedName,
        description: data.description ?? null,
        categoryId: data.categoryId,
        teamId: data.teamId,
        seasonId: data.seasonId,
        shirtType: data.shirtType,
        price: data.price,
        status: 'ACTIVE',
        variants: {
          create: data.variants.map((variant) => ({
            size: variant.size.trim().toUpperCase(),
            stockQuantity: 0,
            status: 'ACTIVE',
          })),
        },
      },
      select: {
        id: true,
        productCode: true,
        name: true,
        variants: { select: { id: true, size: true, stockQuantity: true } },
      },
    });

    return product;
  });

  await notificationEvents.writeAuditLog({
    actorAccountId: admin.id,
    actorNameSnapshot: admin.fullName,
    action: 'ADMIN_PRODUCT_CREATED',
    entityType: 'PRODUCT',
    entityId: product.id,
    entityLabelSnapshot: product.productCode,
    result: 'SUCCESS',
    newData: {
      productCode: product.productCode,
      name: product.name,
      source: 'IMPORT',
      variantCount: product.variants.length,
      stockInitializedToZero: true,
    },
  });
  return product;
}

export async function importAdminProducts(file, adminId) {
  const admin = await prisma.account.findFirst({
    where: { id: adminId, role: 'ADMIN', status: 'ACTIVE' },
    select: { id: true, fullName: true },
  });
  if (!admin) throw new AppError(403, 'ADMIN_ACCOUNT_INVALID', 'Active Admin account is required.');

  let records;
  try {
    records = parseProductImportFile(file);
  } catch (error) {
    throw new AppError(400, 'INVALID_IMPORT_FILE', error.message);
  }

  const imported = [];
  const failed = [];
  for (let index = 0; index < records.length; index += 1) {
    try {
      const product = await importOneProduct(records[index], admin);
      imported.push({
        rowNumber: index + 1,
        productId: product.id,
        productCode: product.productCode,
        name: product.name,
      });
    } catch (error) {
      failed.push({
        rowNumber: index + 1,
        reason: validationMessage(error),
        record: records[index],
      });
    }
  }

  return {
    summary: {
      totalRecords: records.length,
      importedCount: imported.length,
      failedCount: failed.length,
    },
    imported,
    failed,
    failedRecordsDownload: failed.length > 0 ? {
      fileName: 'product-import-errors.json',
      contentType: 'application/json; charset=utf-8',
      content: JSON.stringify({
        products: failed.map((item) => item.record),
        errors: failed.map(({ rowNumber, reason }) => ({ rowNumber, reason })),
      }, null, 2),
    } : null,
  };
}


export async function exportAdminProducts(query) {
  const where = buildAdminProductConditions(query);
  const sortColumns = {
    name: Prisma.raw('p.name'),
    productCode: Prisma.raw('p.product_code'),
    price: Prisma.raw('p.price'),
    createdAt: Prisma.raw('p.created_at'),
    updatedAt: Prisma.raw('p.updated_at'),
  };
  const order = Prisma.raw(query.sortOrder.toUpperCase());
  const ids = await prisma.$queryRaw`
    SELECT p.id
    FROM products p
    WHERE ${where}
    ORDER BY ${sortColumns[query.sortBy]} ${order}, p.id ASC
    LIMIT 5001
  `;
  if (ids.length > 5000) {
    throw new AppError(422, 'EXPORT_RESULT_TOO_LARGE', 'Export is limited to 5,000 products per file. Narrow the filters and retry.');
  }
  if (ids.length === 0) return [];
  const products = await prisma.product.findMany({
    where: { id: { in: ids.map((item) => item.id) } },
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
      category: { select: { name: true } },
      team: { select: { name: true } },
      season: { select: { name: true } },
      variants: {
        select: { size: true, stockQuantity: true, status: true },
        orderBy: [{ size: 'asc' }, { id: 'asc' }],
      },
    },
  });
  const productsById = new Map(products.map((product) => [product.id, product]));
  return buildProductExportRecords(ids
    .map((item) => productsById.get(item.id))
    .filter(Boolean));
}
