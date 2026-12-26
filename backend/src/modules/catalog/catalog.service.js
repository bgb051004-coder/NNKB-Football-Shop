import prisma from '../../config/prisma.js';
import { normalizeCatalogName } from './name-normalization.js';
import { AppError } from '../../utils/app-error.js';

const entityConfig = {
  category: {
    model: prisma.category,
    label: 'Category',
    conflictCode: 'CATEGORY_NAME_CONFLICT',
  },
  team: {
    model: prisma.team,
    label: 'Team',
    conflictCode: 'TEAM_NAME_CONFLICT',
  },
};

const catalogSelect = {
  id: true,
  name: true,
  description: true,
  status: true,
  createdAt: true,
  updatedAt: true,
};

function getEntityConfig(entity) {
  const config = entityConfig[entity];
  if (!config) throw new TypeError(`Unsupported catalog entity: ${entity}`);
  return {
    ...config,
    select: entity === 'team'
      ? { ...catalogSelect, teamType: true }
      : catalogSelect,
  };
}

function assertOfficialCategoryName(name) {
  const normalized = normalizeCatalogName(name);
  if (!['clb', 'dtqg'].includes(normalized)) {
    throw new AppError(
      422,
      'VALIDATION_ERROR',
      'Chỉ hỗ trợ hai danh mục CLB và ĐTQG.',
      [{ field: 'name', message: 'Tên danh mục phải là CLB hoặc ĐTQG.' }]
    );
  }
  return normalized;
}

function canonicalCategoryName(name) {
  return assertOfficialCategoryName(name) === 'clb' ? 'CLB' : 'ĐTQG';
}

function throwNameConflict(error, config) {
  if (error?.code !== 'P2002') throw error;
  throw new AppError(
    409,
    config.conflictCode,
    `${config.label} name is already in use.`,
    [{ field: 'name', message: `${config.label} name must be unique after normalization.` }]
  );
}

function buildProductName(teamName, seasonName, shirtType) {
  return `${teamName} ${seasonName} ${shirtType}`;
}

export async function listCatalogEntries(
  entity,
  { page, limit, keyword, status, sortBy, sortOrder }
) {
  const { model, select } = getEntityConfig(entity);
  const normalizedKeyword = keyword ? normalizeCatalogName(keyword) : '';
  const searchConditions = keyword
    ? [
        { name: { contains: keyword, mode: 'insensitive' } },
        ...(normalizedKeyword ? [{ normalizedName: { contains: normalizedKeyword } }] : []),
      ]
    : [];
  const where = {
    ...(status ? { status } : {}),
    ...(searchConditions.length > 0 ? { OR: searchConditions } : {}),
  };
  const skip = (page - 1) * limit;
  const [items, totalItems] = await prisma.$transaction([
    model.findMany({
      where,
      select,
      orderBy: [{ [sortBy]: sortOrder }, { id: 'asc' }],
      skip,
      take: limit,
    }),
    model.count({ where }),
  ]);
  return {
    items,
    pagination: { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) },
  };
}

export async function getCatalogEntry(entity, id) {
  const { model, label, select } = getEntityConfig(entity);
  const entry = await model.findUnique({
    where: { id },
    select: { ...select, _count: { select: { products: true } } },
  });
  if (!entry) throw new AppError(404, `${entity.toUpperCase()}_NOT_FOUND`, `${label} was not found.`);
  const { _count, ...publicEntry } = entry;
  return { ...publicEntry, productCount: _count.products };
}

export async function createCatalogEntry(entity, input) {
  const config = getEntityConfig(entity);
  const normalizedName = entity === 'category'
    ? normalizeCatalogName(canonicalCategoryName(input.name))
    : normalizeCatalogName(input.name);
  const name = entity === 'category' ? canonicalCategoryName(input.name) : input.name;
  try {
    return await config.model.create({
      data: {
        name,
        normalizedName,
        ...(entity === 'team' ? { teamType: input.teamType ?? 'CLUB' } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        status: 'ACTIVE',
      },
      select: config.select,
    });
  } catch (error) {
    throwNameConflict(error, config);
  }
}

export async function updateCatalogEntry(entity, id, input) {
  const config = getEntityConfig(entity);
  if (entity === 'category') {
    const data = {
      ...(input.description !== undefined ? { description: input.description } : {}),
    };
    if (input.name !== undefined) {
      const canonicalName = canonicalCategoryName(input.name);
      const normalizedName = normalizeCatalogName(canonicalName);
      const current = await prisma.category.findUnique({
        where: { id },
        select: { normalizedName: true, _count: { select: { products: true } } },
      });
      if (!current) throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category was not found.');
      if (current.normalizedName !== normalizedName && current._count.products > 0) {
        throw new AppError(409, 'CATEGORY_IN_USE', 'Không thể đổi loại danh mục khi đã có sản phẩm sử dụng.');
      }
      data.name = canonicalName;
      data.normalizedName = normalizedName;
    }
    try {
      return await prisma.category.update({ where: { id }, data, select: config.select });
    } catch (error) {
      if (error?.code === 'P2025') throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category was not found.');
      throwNameConflict(error, config);
    }
  }

  try {
    return await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM teams WHERE id = ${id}::uuid FOR UPDATE`;
      const current = await tx.team.findUnique({
        where: { id },
        select: { name: true, teamType: true, _count: { select: { products: true } } },
      });
      if (!current) throw new AppError(404, 'TEAM_NOT_FOUND', 'Team was not found.');
      if (input.teamType !== undefined
        && input.teamType !== current.teamType
        && current._count.products > 0) {
        throw new AppError(409, 'TEAM_TYPE_IN_USE', 'Không thể đổi loại đội bóng khi đội đã có sản phẩm.');
      }
      const data = {
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.name !== undefined
          ? { name: input.name, normalizedName: normalizeCatalogName(input.name) }
          : {}),
        ...(input.teamType !== undefined ? { teamType: input.teamType } : {}),
      };
      const updated = await tx.team.update({ where: { id }, data, select: config.select });
      if (input.name !== undefined && input.name !== current.name) {
        const products = await tx.product.findMany({
          where: { teamId: id },
          select: { id: true, shirtType: true, season: { select: { name: true } } },
        });
        for (const product of products) {
          await tx.product.update({
            where: { id: product.id },
            data: { name: buildProductName(updated.name, product.season.name, product.shirtType) },
          });
        }
      }
      return updated;
    });
  } catch (error) {
    if (error?.code === 'P2025') throw new AppError(404, 'TEAM_NOT_FOUND', 'Team was not found.');
    throwNameConflict(error, config);
  }
}

export async function updateCatalogStatus(entity, id, status) {
  const config = getEntityConfig(entity);
  try {
    return await config.model.update({
      where: { id },
      data: { status },
      select: config.select,
    });
  } catch (error) {
    if (error?.code === 'P2025') {
      throw new AppError(404, `${entity.toUpperCase()}_NOT_FOUND`, `${config.label} was not found.`);
    }
    throw error;
  }
}
