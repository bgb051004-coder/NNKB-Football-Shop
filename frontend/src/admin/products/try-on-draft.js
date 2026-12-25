export const TRY_ON_POINTS = [
  { key: 'leftShoulder', label: 'Vai trái' },
  { key: 'rightShoulder', label: 'Vai phải' },
  { key: 'hem', label: 'Gấu áo' },
];
/** Khoảng cách tối thiểu giữa các điểm, theo phần trăm, giống backend. */
const MIN_GAP = 5;
const percent = (value) => Math.round(Math.min(100, Math.max(0, value)) * 100) / 100;
const complete = (anchors) => TRY_ON_POINTS.every(({ key }) => anchors[key]);

export function toTryOnDraft(product) {
  return { file: null, imageUrl: product?.tryOnImageUrl || '', anchors: product?.tryOnAnchors || {}, enabled: Boolean(product?.tryOnEnabled) };
}

/** Đặt một điểm. Vai trái của người mặc luôn nằm bên phải ảnh, nên bấm ngược thì đổi lại. */
export function placeAnchor(anchors, key, point, { swap = true } = {}) {
  const next = { ...anchors, [key]: { x: percent(point.x), y: percent(point.y) } };
  const { leftShoulder: left, rightShoulder: right } = next;
  return swap && left && right && left.x < right.x ? { ...next, leftShoulder: right, rightShoulder: left } : next;
}

export function anchorProblem(anchors) {
  const { leftShoulder: left, rightShoulder: right, hem } = anchors;
  if (left && right && left.x - right.x < MIN_GAP) return 'Vai trái phải nằm bên phải vai phải trên ảnh, và cách ra một khoảng.';
  if (hem && [left, right].some((shoulder) => shoulder && hem.y - shoulder.y < MIN_GAP)) return 'Gấu áo phải nằm thấp hơn hai vai.';
  return '';
}

export function tryOnReady({ file, imageUrl, anchors }) {
  return Boolean(file || imageUrl) && complete(anchors) && !anchorProblem(anchors);
}

/** Lỗi chặn lưu: ba điểm phải đủ hoặc chưa bấm điểm nào. */
export function tryOnSaveError({ anchors }) {
  if (anchorProblem(anchors)) return 'Ảnh thử áo: ' + anchorProblem(anchors);
  return Object.keys(anchors).length && !complete(anchors) ? 'Ảnh thử áo: hãy bấm đủ ba điểm vai trái, vai phải và gấu áo.' : '';
}

/** Thêm phần thử áo vào form gửi đi. Trả về false khi không có gì thay đổi. */
export function appendTryOn(form, draft, original) {
  if (original.imageUrl && !draft.imageUrl && !draft.file) {
    form.append('removeTryOnImage', 'true');
    return true;
  }
  const anchorsChanged = JSON.stringify(draft.anchors) !== JSON.stringify(original.anchors);
  if (!draft.file && !anchorsChanged && draft.enabled === original.enabled) return false;
  if (draft.file) form.append('tryOnImage', draft.file);
  if (complete(draft.anchors)) form.append('tryOnAnchors', JSON.stringify(draft.anchors));
  form.append('tryOnEnabled', String(draft.enabled));
  return true;
}
