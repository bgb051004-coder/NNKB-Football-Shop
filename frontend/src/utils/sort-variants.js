const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

/** Xếp cỡ áo từ nhỏ tới lớn; cỡ lạ (28, 30, Trẻ em…) đứng sau theo thứ tự chữ. */
export function sortVariants(variants) {
  const rank = (variant) => { const index = SIZE_ORDER.indexOf(String(variant.size || '').trim().toUpperCase()); return index === -1 ? SIZE_ORDER.length : index; };
  return [...variants].sort((a, b) => rank(a) - rank(b) || String(a.size).localeCompare(String(b.size), 'vi', { numeric: true }));
}
