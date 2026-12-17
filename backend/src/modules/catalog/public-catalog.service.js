import prisma from '../../config/prisma.js';

const publicCatalog = {
  category: {
    model: prisma.category,
    select: { id: true, name: true },
  },
  team: {
    model: prisma.team,
    select: { id: true, name: true },
  },
  season: {
    model: prisma.season,
    select: {
      id: true,
      name: true,
      startYear: true,
      endYear: true,
    },
  },
};

export async function listPublicCatalogEntries(entity) {
  const config = publicCatalog[entity];

  if (!config) {
    throw new TypeError(`Unsupported public catalog entity: ${entity}`);
  }

  return config.model.findMany({
    where: { status: 'ACTIVE' },
    select: config.select,
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
  });
}
