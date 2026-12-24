export function normalizeKeyword(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

// Treat SQL LIKE special characters as literal characters.
export function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}
