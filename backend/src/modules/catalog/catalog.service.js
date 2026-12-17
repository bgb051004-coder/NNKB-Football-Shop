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

  if (!config) {
    throw new TypeError(`Unsupported catalog entity: ${entity}`);
  }

  return config;
}

function throwNameConflict(error, config) {
  if (error?.code !== 'P2002') {
    throw error;
  }

  throw new AppError(
    409,
    config.conflictCode,
    `${config.label} name is already in use.`,
    [{ field: 'name', message: `${config.label} name must be unique after normalization.` }]
  );
}

export async function listCatalogEntries(
  entity,
  { page, limit, keyword, status, sortBy, sortOrder }
) {
  const { model } = getEntityConfig(entity);
  const normalizedKeyword = keyword ? normalizeCatalogName(keyword) : '';
  const searchConditions = keyword
    ? [
        { name: { contains: keyword, mode: 'insensitive' } },
        ...(normalizedKeyword
          ? [{ normalizedName: { contains: normalizedKeyword } }]
          : []),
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
      select: catalogSelect,
      orderBy: [{ [sortBy]: sortOrder }, { id: 'asc' }],
      skip,
      take: limit,
    }),
    model.count({ where }),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
    },
  };
}

export async function getCatalogEntry(entity, id) {
  const { model, label } = getEntityConfig(entity);
  const entry = await model.findUnique({
    where: { id },
    select: {
      ...catalogSelect,
      _count: { select: { products: true } },
    },
  });

  if (!entry) {
    throw new AppError(404, `${entity.toUpperCase()}_NOT_FOUND`, `${label} was not found.`);
  }

  const { _count, ...publicEntry } = entry;
  return { ...publicEntry, productCount: _count.products };
}

export async function createCatalogEntry(entity, input) {
  const config = getEntityConfig(entity);

  try {
    return await config.model.create({
      data: {
        name: input.name,
        normalizedName: normalizeCatalogName(input.name),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        status: 'ACTIVE',
      },
      select: catalogSelect,
    });
  } catch (error) {
    throwNameConflict(error, config);
  }
}

export async function updateCatalogEntry(entity, id, input) {
  const config = getEntityConfig(entity);
  const data = {
    ...(input.description !== undefined
      ? { description: input.description }
      : {}),
    ...(input.name !== undefined
      ? {
          name: input.name,
          normalizedName: normalizeCatalogName(input.name),
        }
      : {}),
  };

  try {
    return await config.model.update({
      where: { id },
      data,
      select: catalogSelect,
    });
  } catch (error) {
    if (error?.code === 'P2025') {
      throw new AppError(404, `${entity.toUpperCase()}_NOT_FOUND`, `${config.label} was not found.`);
    }

    throwNameConflict(error, config);
  }
}

export async function updateCatalogStatus(entity, id, status) {
  const config = getEntityConfig(entity);

  try {
    return await config.model.update({
      where: { id },
      data: { status },
      select: catalogSelect,
    });
  } catch (error) {
    if (error?.code === 'P2025') {
      throw new AppError(404, `${entity.toUpperCase()}_NOT_FOUND`, `${config.label} was not found.`);
    }

    throw error;
  }
}
