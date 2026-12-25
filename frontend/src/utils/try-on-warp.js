// Uốn áo theo dáng người: tay áo xoay theo cánh tay, thân áo thon và lệch theo hông.
// Chỉ có phép tính. (u, v) là tọa độ trên áo: u = -1 và 1 ở hai vai, v = 0 ở vai và 1 ở gấu.
import { byX, clamp, distance, middle } from './try-on-geometry.js';

const U_STEP = 0.01;
const U_LIMIT = 2.5;
const SIDES = [-1, 1];
/** Vùng chuyển tiếp từ thân sang tay áo, để vai áo cong mềm thay vì gãy. */
const SLEEVE_BLEND = 0.22;
/** Giơ tay cao hơn mức này thì tay áo thật cũng dồn lại chứ không theo hết. */
const MAX_RAISE = (75 * Math.PI) / 180;
const MAX_LOWER = (50 * Math.PI) / 180;
/** Hông thật rộng hơn khoảng cách hai khớp hông chừng này. */
const HIP_WIDTH = 1.95;
const TAPER = { min: 0.97, max: 1.15 };
const smoothstep = (from, to, value) => { const t = clamp((value - from) / (to - from), 0, 1); return t * t * (3 - 2 * t); };

export function shirtAxes(anchors, image) {
  const toPixels = ({ x, y }) => ({ x: (x / 100) * image.width, y: (y / 100) * image.height });
  const [start, end] = byX(toPixels(anchors.leftShoulder), toPixels(anchors.rightShoulder));
  const center = middle(start, end);
  const angle = Math.atan2(end.y - start.y, end.x - start.x);
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const half = distance(start, end) / 2;
  const hem = toPixels(anchors.hem);
  const length = (hem.y - center.y) * cos - (hem.x - center.x) * sin;
  return {
    half, length,
    at: (u, v) => ({ x: center.x + cos * u * half - sin * v * length, y: center.y + sin * u * half + cos * v * length }),
    from: ({ x, y }) => ({ u: ((x - center.x) * cos + (y - center.y) * sin) / half, v: ((y - center.y) * cos - (x - center.x) * sin) / length }),
  };
}

function readSide(axes, opaque, side) {
  const solid = (u, v) => { const point = axes.at(u * side, v); return opaque(point.x, point.y); };
  const extent = (v) => { let u = 0; while (u < U_LIMIT && solid(u, v)) u += U_STEP; return u; };
  const widths = [];
  for (let v = 0.6; v <= 0.9; v += 0.05) widths.push(extent(v));
  const torso = widths.sort((a, b) => a - b)[Math.floor(widths.length / 2)];
  if (torso < 0.3 || torso > 1.6) return null;
  let armpit = 0.9;
  while (armpit > 0.08 && extent(armpit - 0.01) <= torso * 1.08) armpit -= 0.01;
  // Không có khe giữa tay và thân (áo khoanh tay, ảnh xếp gọn) thì không tách được tay áo.
  if (armpit > 0.7) return null;

  const edge = (v) => {
    const inner = Math.min(extent(v), torso * 1.08);
    let outer = inner + U_STEP;
    while (outer < U_LIMIT && !solid(outer, v)) outer += U_STEP;
    return inner + Math.min(0.05, (outer - inner) / 2);
  };
  const boundary = (v, below) => {
    if (below) return edge(Math.min(v, 0.98));
    if (v <= 0) return 1;
    return 1 + (edge(armpit + 0.02) - 1) * clamp(v / armpit, 0, 1);
  };
  let [count, sumU, sumV, reach] = [0, 0, 0, 1];
  for (let v = 0; v <= 1.2; v += 0.02) {
    for (let u = boundary(v, v > armpit); u < U_LIMIT; u += 0.02) {
      if (!solid(u, v)) continue;
      count += 1; sumU += u; sumV += v; reach = Math.max(reach, u);
    }
  }
  const pivot = axes.at(boundary(armpit / 2, false) * side, armpit / 2);
  const sleeve = count >= 30 ? axes.at((sumU / count) * side, sumV / count) : null;
  return { side, torso, armpit, boundary, reach: reach + 0.06, pivot, sleeve };
}

/** Tìm thân, nách và tay áo từ phần không trong suốt. opaque(x, y) nhận pixel trên ảnh. Trả về null khi không nhận ra dáng áo. */
export function readShirt({ anchors, image, opaque }) {
  const axes = shirtAxes(anchors, image);
  if (!(axes.half > 0) || !(axes.length > 0)) return null;
  const sides = SIDES.map((side) => readSide(axes, opaque, side));
  return sides.includes(null) ? null : { axes, sides, image, opaque };
}

/** Lưới tam giác phủ lên áo. Làm một lần cho mỗi áo; mỗi khung hình chỉ tính lại vị trí các đỉnh. */
export function buildMesh({ axes, sides, image, opaque }) {
  const corners = [[0, 0], [image.width, 0], [0, image.height], [image.width, image.height]].map(([x, y]) => axes.from({ x, y }).v);
  const [top, bottom] = [Math.min(...corners, -0.05), Math.max(...corners, 1.05)];
  const armpit = (sides[0].armpit + sides[1].armpit) / 2;
  const below = armpit + 0.04;
  const rows = [top, top / 2, 0, armpit / 4, armpit / 2, (armpit * 3) / 4, armpit].map((v) => ({ v, below: false }));
  for (let step = 0; step <= 7; step += 1) rows.push({ v: below + ((bottom - below) * step) / 7, below: true });
  const vertices = [];
  const cells = [];
  const add = (u, v, side, weight) => vertices.push({ ...axes.at(u, v), v, side, weight }) - 1;
  const strips = { torso: [], sleeves: [[], []] };
  for (const { v, below: under } of rows) {
    const [left, right] = sides.map((side) => side.boundary(v, under));
    strips.torso.push([0, 0.12, 0.5, 0.88, 1].map((t) => add(-left + (left + right) * t, v, -1, 0)));
    sides.forEach((side, index) => {
      const inner = side.boundary(v, under);
      const outer = Math.max(side.reach, inner + 0.1);
      strips.sleeves[index].push([0, 0.35, 0.7, 1, null].map((t) => {
        const u = t === null ? outer : inner + Math.min(SLEEVE_BLEND, outer - inner) * t;
        // Dưới nách, tay áo tách rời thân nên xoay hết; trên nách thì xoay dần từ đường ráp vai.
        return add(u * side.side, v, index, !side.sleeve ? 0 : under ? 1 : smoothstep(0, SLEEVE_BLEND, u - inner));
      }));
    });
  }
  const visible = (cell) => {
    const [a, b, c, d] = cell.map((index) => vertices[index]);
    for (let s = 0; s <= 6; s += 1) for (let t = 0; t <= 6; t += 1) {
      const mix = (key) => (a[key] * (6 - s) + b[key] * s) * (6 - t) / 36 + (d[key] * (6 - s) + c[key] * s) * t / 36;
      if (opaque(mix('x'), mix('y'))) return true;
    }
    return false;
  };
  for (const strip of [strips.torso, ...strips.sleeves]) {
    for (let row = 1; row < strip.length; row += 1) for (let column = 1; column < strip[row].length; column += 1) {
      const cell = [strip[row - 1][column - 1], strip[row - 1][column], strip[row][column], strip[row][column - 1]];
      if (visible(cell)) cells.push(cell);
    }
  }
  return { vertices, cells };
}

/** Góc xoay của từng tay áo, tính theo hướng từ vai tới khuỷu. */
function sleeveTurns(sides, toBody, joints, elbows, shoulderWidth) {
  return sides.map((side, index) => {
    const elbow = elbows[index];
    if (!side.sleeve || !elbow) return 0;
    const [pivot, tip] = [toBody(side.pivot), toBody(side.sleeve)];
    let turn = Math.atan2(elbow.y - joints[index].y, elbow.x - joints[index].x) - Math.atan2(tip.y - pivot.y, tip.x - pivot.x);
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    // Tay chĩa về phía camera thì khuỷu gần trùng vai, hướng không đáng tin.
    const trust = clamp(distance(elbow, joints[index]) / (shoulderWidth * 0.5), 0, 1);
    // Số dương là giơ lên, cho cả hai bên.
    return clamp(-turn * side.side, -MAX_LOWER, MAX_RAISE) * -side.side * trust;
  });
}

/** Vị trí mới của các đỉnh lưới trên khung vẽ. matrix lấy từ placeShirt, body từ readBody. */
export function warpMesh({ mesh, shape, matrix, body }) {
  const { axes, sides } = shape;
  const order = body.shoulders[0].x <= body.shoulders[1].x ? [0, 1] : [1, 0];
  const joints = order.map((index) => body.shoulders[index]);
  const elbows = order.map((index) => body.elbows?.[index] ?? null);
  const shoulderWidth = distance(...joints);
  const axis = { x: (joints[1].x - joints[0].x) / shoulderWidth, y: (joints[1].y - joints[0].y) / shoulderWidth };
  const place = ({ x, y }) => ({ x: matrix.a * x + matrix.c * y + matrix.e, y: matrix.b * x + matrix.d * y + matrix.f });
  const center = place(axes.at(0, 0));

  let [taper, shift] = [1, 0];
  if (body.hips) {
    const hemWidth = distance(place(axes.at(-sides[0].torso, 1)), place(axes.at(sides[1].torso, 1)));
    taper = clamp((distance(...body.hips) * HIP_WIDTH) / hemWidth, TAPER.min, TAPER.max);
    const hip = middle(...body.hips);
    shift = clamp((hip.x - center.x) * axis.x + (hip.y - center.y) * axis.y, -0.35 * shoulderWidth, 0.35 * shoulderWidth);
  }
  const follow = (point, v) => {
    const placed = place(point);
    const amount = smoothstep(0, 1, v);
    const across = (placed.x - center.x) * axis.x + (placed.y - center.y) * axis.y;
    const move = (across * (taper - 1) + shift) * amount;
    return { x: placed.x + axis.x * move, y: placed.y + axis.y * move };
  };
  const turns = sleeveTurns(sides, place, joints, elbows, shoulderWidth);
  // Giơ tay thì tay áo quay quanh đầu vai, hạ tay thì quay quanh giữa đường ráp vai.
  const pivots = sides.map((side, index) => (turns[index] * side.side < 0 ? follow(axes.at(side.side, 0), 0) : follow(side.pivot, side.armpit / 2)));
  return mesh.vertices.map((vertex) => {
    const point = follow(vertex, vertex.v);
    if (!vertex.weight || !turns[vertex.side]) return point;
    const angle = turns[vertex.side] * vertex.weight;
    const [cos, sin, pivot] = [Math.cos(angle), Math.sin(angle), pivots[vertex.side]];
    const [dx, dy] = [point.x - pivot.x, point.y - pivot.y];
    return { x: pivot.x + dx * cos - dy * sin, y: pivot.y + dx * sin + dy * cos };
  });
}
