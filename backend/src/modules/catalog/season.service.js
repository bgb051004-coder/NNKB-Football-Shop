import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';

const seasonSelect = {
  id: true,
  name: true,
  description: true,
  startYear: true,
  endYear: true,
  status: true,
  createdAt: true,
  updatedAt: true,
};

function assertYearRange(startYear, endYear) {
  if (startYear > endYear) {
    throw new AppError(
      422,
      'VALIDATION_ERROR',
      'Season startYear must be less than or equal to endYear.',
      [{
        field: 'endYear',
        message: 'endYear must be greater than or equal to startYear.',
      }]
    );
  }
}

function mapSeasonConstraintError(error) {
  if (error?.code === 'P2004') {
    throw new AppError(
      422,
      'VALIDATION_ERROR',
      'Season startYear must be less than or equal to endYear.',
      [{
        field: 'endYear',
        message: 'endYear must be greater than or equal to startYear.',
      }]
    );
  }

  throw error;
}

function notFoundError() {
  return new AppError(404, 'SEASON_NOT_FOUND', 'Season was not found.');
}

export async function listSeasons({
  page,
  limit,
  keyword,
  status,
  sortBy,
  sortOrder,
}) {
  const where = {
    ...(status ? { status } : {}),
    ...(keyword ? { name: { contains: keyword, mode: 'insensitive' } } : {}),
  };
  const skip = (page - 1) * limit;
  const [items, totalItems] = await prisma.$transaction([
    prisma.season.findMany({
      where,
      select: seasonSelect,
      orderBy: [{ [sortBy]: sortOrder }, { id: 'asc' }],
      skip,
      take: limit,
    }),
    prisma.season.count({ where }),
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

export async function getSeason(id) {
  const season = await prisma.season.findUnique({
    where: { id },
    select: {
      ...seasonSelect,
      _count: { select: { products: true } },
    },
  });

  if (!season) {
    throw notFoundError();
  }

  const { _count, ...publicSeason } = season;
  return { ...publicSeason, productCount: _count.products };
}

export async function createSeason(input) {
  assertYearRange(input.startYear, input.endYear);

  try {
    return await prisma.season.create({
      data: {
        name: input.name,
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        startYear: input.startYear,
        endYear: input.endYear,
        status: 'ACTIVE',
      },
      select: seasonSelect,
    });
  } catch (error) {
    mapSeasonConstraintError(error);
  }
}

export async function updateSeason(id, input) {
  try {
    return await prisma.$transaction(async (transaction) => {
      const lockedRows = await transaction.$queryRaw`
        SELECT "id"
        FROM "seasons"
        WHERE "id" = ${id}::uuid
        FOR UPDATE
      `;

      if (lockedRows.length === 0) {
        throw notFoundError();
      }

      const current = await transaction.season.findUnique({
        where: { id },
        select: { startYear: true, endYear: true },
      });

      const startYear = input.startYear ?? current.startYear;
      const endYear = input.endYear ?? current.endYear;
      assertYearRange(startYear, endYear);

      return transaction.season.update({
        where: { id },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.description !== undefined
            ? { description: input.description }
            : {}),
          ...(input.startYear !== undefined ? { startYear } : {}),
          ...(input.endYear !== undefined ? { endYear } : {}),
        },
        select: seasonSelect,
      });
    });
  } catch (error) {
    if (error?.code === 'P2025') {
      throw notFoundError();
    }

    mapSeasonConstraintError(error);
  }
}

export async function updateSeasonStatus(id, status) {
  try {
    return await prisma.season.update({
      where: { id },
      data: { status },
      select: seasonSelect,
    });
  } catch (error) {
    if (error?.code === 'P2025') {
      throw notFoundError();
    }

    throw error;
  }
}
