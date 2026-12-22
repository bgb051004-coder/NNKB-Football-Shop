import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';
import { parseProductImportFile } from './product-data-format.js';
import { adminProductImportRecordSchema } from './admin-product-import.validation.js';

function validationMessage(error) {
  if (error instanceof AppError) return error.message;
  if (error?.issues) {
    return error.issues.map((issue) => `${issue.path.join('.') || 'record'}: ${issue.message}`).join('; ');
  }
  return 'Record could not be imported. Check catalog references and required fields.';
}

async function importOneProduct(record, admin) {
  const parsed = adminProductImportRecordSchema.safeParse(record);
  if (!parsed.success) throw parsed.error;
  const data = parsed.data;

  return prisma.$transaction(async (tx) => {
    const [category, team, season] = await Promise.all([
      tx.category.findFirst({
        where: { id: data.categoryId, status: 'ACTIVE' },
        select: { id: true },
      }),
      tx.team.findFirst({
        where: { id: data.teamId, status: 'ACTIVE' },
        select: { id: true },
      }),
      data.seasonId
        ? tx.season.findFirst({
            where: { id: data.seasonId, status: 'ACTIVE' },
            select: { id: true },
          })
        : Promise.resolve(null),
    ]);
    if (!category) throw new AppError(422, 'IMPORT_CATEGORY_INVALID', 'categoryId must reference an ACTIVE Category.');
    if (!team) throw new AppError(422, 'IMPORT_TEAM_INVALID', 'teamId must reference an ACTIVE Team.');
    if (data.seasonId && !season) throw new AppError(422, 'IMPORT_SEASON_INVALID', 'seasonId must reference an ACTIVE Season.');

    const product = await tx.product.create({
      data: {
        name: data.name,
        description: data.description ?? null,
        categoryId: data.categoryId,
        teamId: data.teamId,
        seasonId: data.seasonId ?? null,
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

    await tx.auditLog.create({
      data: {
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
      },
    });
    return product;
  });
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
