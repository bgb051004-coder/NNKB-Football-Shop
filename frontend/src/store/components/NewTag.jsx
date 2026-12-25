const NEW_DAYS = 30;
const NEW_SINCE = Date.now() - NEW_DAYS * 24 * 60 * 60 * 1000;

/** Chữ dọc "Mới" ở góc ảnh, cho áo thêm trong 30 ngày gần nhất. */
export default function NewTag({ createdAt }) {
  if (!createdAt || new Date(createdAt).getTime() < NEW_SINCE) return null;
  return <span className="pointer-events-none absolute top-3 left-2 rotate-180 text-xs uppercase [writing-mode:vertical-rl]">Mới</span>;
}
