/** Ảnh nền của cửa hàng, lấy từ Unsplash (đã dùng từ bản đầu của dự án). */
function unsplash(id, widths) {
  const url = (width) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`;
  return { src: url(widths.at(-1)), srcSet: widths.map((width) => `${url(width)} ${width}w`).join(', ') };
}

export const BALL_ON_GRASS = unsplash('photo-1574629810360-7efbbe195018', [800, 1600, 2400]);
export const STADIUM = unsplash('photo-1522778119026-d647f0596c20', [600, 1200]);
export const PLAYER = unsplash('photo-1517466787929-bc90951d0974', [600, 1200]);
