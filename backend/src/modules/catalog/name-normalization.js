export function normalizeCatalogName(name) {
  if (typeof name !== 'string') {
    throw new TypeError('Catalog name must be a string.');
  }

  return name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[đĐ]/gu, 'd')
    .toLowerCase()
    .trim()
    .replace(/\s+/gu, ' ');
}
