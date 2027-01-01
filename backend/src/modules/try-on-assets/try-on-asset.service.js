import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';

const ASSET_FILENAME_PATTERN =
  /^[A-Z0-9]{2,20}_(HOME|AWAY|THIRD|UNKNOWN)_(FRONT|BACK|SIDE|UNKNOWN)_\d{3}\.(jpg|png)$/;

function serializeAsset(asset) {
  if (
    typeof asset.fileName !== 'string'
    || !ASSET_FILENAME_PATTERN.test(asset.fileName)
    || asset.storagePath !== `try-on/assets/${asset.fileName}`
  ) {
    throw new AppError(
      500,
      'TRY_ON_ASSET_METADATA_INVALID',
      'Try-On asset metadata is invalid.'
    );
  }

  return {
    id: asset.id,
    assetCode: asset.assetCode,
    fileName: asset.fileName,
    clubCode: asset.clubCode,
    kitType: asset.kitType,
    viewType: asset.viewType,
    isActive: asset.isActive,
    assetUrl: `/uploads/try-on/${encodeURIComponent(asset.fileName)}`,
    createdAt: asset.createdAt,
    updatedAt: asset.updatedAt,
  };
}

export async function listTryOnAssets(query) {
  const where = {
    ...(query.clubCode ? { clubCode: query.clubCode } : {}),
    ...(query.kitType ? { kitType: query.kitType } : {}),
    ...(query.viewType ? { viewType: query.viewType } : {}),
    ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
  };
  const skip = (query.page - 1) * query.limit;

  const [totalItems, assets] = await Promise.all([
    prisma.tryOnAsset.count({ where }),
    prisma.tryOnAsset.findMany({
      where,
      orderBy: [
        { clubCode: 'asc' },
        { kitType: 'asc' },
        { viewType: 'asc' },
        { assetCode: 'asc' },
      ],
      skip,
      take: query.limit,
    }),
  ]);

  return {
    items: assets.map(serializeAsset),
    pagination: {
      page: query.page,
      limit: query.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / query.limit),
    },
  };
}

export async function listAdminProductTryOnAssets(productId) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true },
  });

  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
  }

  const links = await prisma.productTryOnAssetLink.findMany({
    where: { productId },
    include: { asset: true },
    orderBy: [
      { displayOrder: 'asc' },
      { asset: { assetCode: 'asc' } },
    ],
  });

  return links.map((link) => ({
    ...serializeAsset(link.asset),
    isDefault: link.isDefault,
    displayOrder: link.displayOrder,
    linkedAt: link.createdAt,
  }));
}

export async function replaceAdminProductTryOnAssets(productId, assets) {
  return prisma.$transaction(async (tx) => {
    const product = await tx.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });

    if (!product) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
    }

    const assetIds = assets.map(({ assetId }) => assetId);
    if (assetIds.length > 0) {
      const foundAssets = await tx.tryOnAsset.findMany({
        where: { id: { in: assetIds } },
        select: { id: true, isActive: true },
      });

      if (foundAssets.length !== assetIds.length) {
        throw new AppError(
          404,
          'TRY_ON_ASSET_NOT_FOUND',
          'One or more Try-On assets were not found.'
        );
      }

      const defaultAsset = assets.find(({ isDefault }) => isDefault);
      if (
        defaultAsset
        && !foundAssets.find(({ id }) => id === defaultAsset.assetId)?.isActive
      ) {
        throw new AppError(
          409,
          'TRY_ON_DEFAULT_ASSET_INACTIVE',
          'The default Try-On asset must be active.'
        );
      }
    }

    await tx.productTryOnAssetLink.deleteMany({ where: { productId } });

    if (assets.length > 0) {
      await tx.productTryOnAssetLink.createMany({
        data: assets.map((asset) => ({
          productId,
          assetId: asset.assetId,
          isDefault: asset.isDefault,
          displayOrder: asset.displayOrder,
        })),
      });
    }

    const links = await tx.productTryOnAssetLink.findMany({
      where: { productId },
      include: { asset: true },
      orderBy: [
        { displayOrder: 'asc' },
        { asset: { assetCode: 'asc' } },
      ],
    });

    return links.map((link) => ({
      ...serializeAsset(link.asset),
      isDefault: link.isDefault,
      displayOrder: link.displayOrder,
      linkedAt: link.createdAt,
    }));
  });
}

export async function listPublicProductTryOnAssets(productId) {
  const product = await prisma.product.findFirst({
    where: { id: productId, status: 'ACTIVE' },
    select: { id: true },
  });

  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
  }

  const links = await prisma.productTryOnAssetLink.findMany({
    where: {
      productId,
      asset: { isActive: true },
    },
    include: { asset: true },
    orderBy: [
      { displayOrder: 'asc' },
      { asset: { assetCode: 'asc' } },
    ],
  });

  return links.map((link) => ({
    ...serializeAsset(link.asset),
    isDefault: link.isDefault,
    displayOrder: link.displayOrder,
  }));
}
