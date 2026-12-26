import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';

const seasonSelect = {
  id: true,
  name: true,
  description: true,
  seasonType: true,
  startYear: true,
  endYear: true,
  status: true,
  createdAt: true,
  updatedAt: true,
};

function buildSeasonName(seasonType, startYear, endYear) {
  return seasonType === 'CLUB'
    ? `${startYear}/${String(endYear).slice(-2)}`
    : String(startYear);
}

function assertSeasonRange(seasonType, startYear, endYear) {
  const valid = seasonType === 'CLUB'
    ? endYear === startYear + 1
    : endYear === startYear;
  if (!valid) {
    throw new AppError(
      422,
      'VALIDATION_ERROR',
      seasonType === 'CLUB'
        ? 'Club season must span consecutive years (e.g. 2025/26).'
        : 'National-team season must use the same start and end year.',
      [{ field: 'endYear', message: 'Year range does not match the selected season type.' }]
    );
  }
}

function mapSeasonConstraintError(error) {
  if (error?.code === 'P2004') {
    throw new AppError(422, 'VALIDATION_ERROR', 'Season year range does not match its season type.');
  }
  if (error?.code === 'P2002') {
    throw new AppError(409, 'SEASON_NAME_CONFLICT', 'This season already exists.');
  }
  throw error;
}

function notFoundError() {
  return new AppError(404, 'SEASON_NOT_FOUND', 'Season was not found.');
}

export async function listSeasons({ page, limit, keyword, status, sortBy, sortOrder }) {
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
    pagination: { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) },
  };
}

export async function getSeason(id) {
  const season = await prisma.season.findUnique({
    where: { id },
    select: { ...seasonSelect, _count: { select: { products: true } } },
  });
  if (!season) throw notFoundError();
  const { _count, ...publicSeason } = season;
  return { ...publicSeason, productCount: _count.products };
}

export async function createSeason(input) {
  const seasonType = input.seasonType ?? 'CLUB';
  assertSeasonRange(seasonType, input.startYear, input.endYear);
  const name = buildSeasonName(seasonType, input.startYear, input.endYear);
  try {
    return await prisma.season.create({
      data: {
        name,
        seasonType,
        ...(input.description !== undefined ? { description: input.description } : {}),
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
    return await prisma.$transaction(async (tx) => {
      const lockedRows = await tx.$queryRaw`
        SELECT id FROM seasons WHERE id = ${id}::uuid FOR UPDATE
      `;
      if (lockedRows.length === 0) throw notFoundError();

      const current = await tx.season.findUnique({
        where: { id },
        select: {
          name: true,
          seasonType: true,
          startYear: true,
          endYear: true,
          _count: { select: { products: true } },
        },
      });
      const seasonType = input.seasonType ?? current.seasonType;
      const startYear = input.startYear ?? current.startYear;
      const endYear = input.endYear ?? current.endYear;
      assertSeasonRange(seasonType, startYear, endYear);

      if (seasonType !== current.seasonType && current._count.products > 0) {
        throw new AppError(409, 'SEASON_TYPE_IN_USE', 'Không thể đổi loại mùa giải khi đã có sản phẩm sử dụng.');
      }

      const name = buildSeasonName(seasonType, startYear, endYear);
      const updated = await tx.season.update({
        where: { id },
        data: {
          name,
          seasonType,
          ...(input.description !== undefined ? { description: input.description } : {}),
          startYear,
          endYear,
        },
        select: seasonSelect,
      });

      if (name !== current.name) {
        const products = await tx.product.findMany({
          where: { seasonId: id },
          select: { id: true, shirtType: true, team: { select: { name: true } } },
        });
        for (const product of products) {
          await tx.product.update({
            where: { id: product.id },
            data: { name: `${product.team.name} ${name} ${product.shirtType}` },
          });
        }
      }
      return updated;
    });
  } catch (error) {
    if (error?.code === 'P2025') throw notFoundError();
    mapSeasonConstraintError(error);
  }
}

export async function updateSeasonStatus(id, status) {
  try {
    return await prisma.season.update({ where: { id }, data: { status }, select: seasonSelect });
  } catch (error) {
    if (error?.code === 'P2025') throw notFoundError();
    throw error;
  }
}
