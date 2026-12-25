// Tính chỗ đặt áo lên người. Chỉ có phép tính, không đụng tới DOM nên thử được bằng dữ liệu giả.

/** Điểm vai của MediaPipe nằm ở khớp vai, sâu bên trong mép vai, nên áo phải rộng hơn hẳn mới phủ hết người. */
export const SHOULDER_EASE = 1.4;
/** Khớp vai thấp hơn đỉnh vai, nên nhấc áo lên chừng này so với khoảng cách hai khớp vai. */
export const SHOULDER_LIFT = 0.07;
/** Áo được dài ra hoặc ngắn lại tối đa chừng này so với tỉ lệ gốc để gấu áo tới ngang hông. */
const STRETCH = { min: 0.85, max: 1.2 };
/** Gấu áo nằm thấp hơn khớp hông một chút. */
const HEM_BELOW_HIP = 1.12;
const MIN_SHOULDER_WIDTH = 8;

export const middle = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
export const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
export const byX = (a, b) => [a, b].sort((first, second) => first.x - second.x);
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/**
 * anchors: ba điểm trên ảnh áo, tính bằng phần trăm kích thước ảnh.
 * image: { width, height } của ảnh áo. shoulders: hai vai người, tính bằng pixel trên khung vẽ.
 * hips: hai điểm hông nếu thấy rõ, không có thì giữ đúng tỉ lệ áo.
 * Trả về { a, b, c, d, e, f } cho ctx.setTransform, hoặc null khi không ghép được.
 */
export function placeShirt({ anchors, image, shoulders, hips = null }) {
  if (!anchors || !image?.width || !image?.height || !shoulders) return null;
  const toPixels = ({ x, y }) => ({ x: (x / 100) * image.width, y: (y / 100) * image.height });
  // Ghép theo bên trái, bên phải của hình để camera soi gương vẫn đúng và chữ trên áo không bị ngược.
  const [shirtStart, shirtEnd] = byX(toPixels(anchors.leftShoulder), toPixels(anchors.rightShoulder));
  const [bodyStart, bodyEnd] = byX(...shoulders);
  const shirtWidth = distance(shirtStart, shirtEnd);
  const bodyWidth = distance(bodyStart, bodyEnd);
  if (!(shirtWidth > 0) || !(bodyWidth >= MIN_SHOULDER_WIDTH)) return null;

  const shirtMiddle = middle(shirtStart, shirtEnd);
  const bodyMiddle = middle(bodyStart, bodyEnd);
  const shirtAngle = Math.atan2(shirtEnd.y - shirtStart.y, shirtEnd.x - shirtStart.x);
  const bodyAngle = Math.atan2(bodyEnd.y - bodyStart.y, bodyEnd.x - bodyStart.x);

  // Chiều dài áo đo vuông góc từ đường vai xuống gấu, nên bấm gấu lệch trái phải không làm méo áo.
  const hem = toPixels(anchors.hem);
  const shirtLength = (hem.y - shirtMiddle.y) * Math.cos(shirtAngle) - (hem.x - shirtMiddle.x) * Math.sin(shirtAngle);
  if (!(shirtLength > 0)) return null;
  const scaleX = (bodyWidth * SHOULDER_EASE) / shirtWidth;
  const anchor = { x: bodyMiddle.x + Math.sin(bodyAngle) * bodyWidth * SHOULDER_LIFT, y: bodyMiddle.y - Math.cos(bodyAngle) * bodyWidth * SHOULDER_LIFT };
  const bodyLength = hips ? distance(anchor, middle(...hips)) * HEM_BELOW_HIP : null;
  const scaleY = scaleX * (bodyLength ? clamp(bodyLength / (shirtLength * scaleX), STRETCH.min, STRETCH.max) : 1);

  // Dời giữa vai áo về gốc, xoay thẳng, co giãn, xoay theo vai người rồi đặt vào giữa đỉnh vai người.
  const [cosShirt, sinShirt, cosBody, sinBody] = [Math.cos(shirtAngle), Math.sin(shirtAngle), Math.cos(bodyAngle), Math.sin(bodyAngle)];
  const a = cosBody * scaleX * cosShirt + sinBody * scaleY * sinShirt;
  const b = sinBody * scaleX * cosShirt - cosBody * scaleY * sinShirt;
  const c = cosBody * scaleX * sinShirt - sinBody * scaleY * cosShirt;
  const d = sinBody * scaleX * sinShirt + cosBody * scaleY * cosShirt;
  return { a, b, c, d, e: anchor.x - a * shirtMiddle.x - c * shirtMiddle.y, f: anchor.y - b * shirtMiddle.x - d * shirtMiddle.y };
}

const POINTS = { leftShoulder: 11, rightShoulder: 12, leftElbow: 13, rightElbow: 14, leftHip: 23, rightHip: 24 };
const MIN_VISIBILITY = 0.5;

/** Đổi kết quả MediaPipe (0-1) sang pixel. mirrored: khung hình đang lật như soi gương. Không thấy rõ hai vai thì trả về null. */
export function readBody(landmarks, { width, height }, mirrored = false) {
  const read = (index) => {
    const point = landmarks?.[index];
    if (!point || (point.visibility ?? 1) < MIN_VISIBILITY) return null;
    return { x: (mirrored ? 1 - point.x : point.x) * width, y: point.y * height };
  };
  const shoulders = [read(POINTS.leftShoulder), read(POINTS.rightShoulder)];
  if (shoulders.includes(null)) return null;
  const hips = [read(POINTS.leftHip), read(POINTS.rightHip)];
  // Khuỷu tay xếp cùng thứ tự với vai. Tay nào khuất thì để null.
  return { shoulders, hips: hips.includes(null) ? null : hips, elbows: [read(POINTS.leftElbow), read(POINTS.rightElbow)] };
}

/** Làm mượt chuyển động giữa hai khung hình để áo không rung. */
export function smoothBody(previous, next, amount = 0.45) {
  if (!previous) return next;
  const blend = (from, to) => to.map((point, index) => (point && from[index] ? { x: from[index].x + (point.x - from[index].x) * amount, y: from[index].y + (point.y - from[index].y) * amount } : point));
  return { shoulders: blend(previous.shoulders, next.shoulders), hips: next.hips && previous.hips ? blend(previous.hips, next.hips) : next.hips, elbows: blend(previous.elbows, next.elbows) };
}
