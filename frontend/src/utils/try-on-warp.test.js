import assert from 'node:assert/strict';
import test from 'node:test';
import { placeShirt } from './try-on-geometry.js';
import { buildMesh, readShirt, warpMesh } from './try-on-warp.js';

// Áo giả 1000 x 1000: thân từ x 220 tới 780, hai tay áo xiên ra ngoài, nách ở y 380.
const image = { width: 1000, height: 1000 };
const anchors = { leftShoulder: { x: 86, y: 25 }, rightShoulder: { x: 14, y: 25 }, hem: { x: 50, y: 89 } };
function opaque(x, y) {
  const outward = Math.abs(x - 500);
  if (y >= 150 && y <= 890 && outward <= 280) return true;
  // Tay áo: mép trong đi từ nách ra xa thân dần, mép ngoài đi từ vai xuống.
  return y >= 250 && y <= 460 && outward > 280 && outward <= 360 + (y - 250) * 0.4 && outward >= 280 + (y - 380) * 0.4;
}
const shape = readShirt({ anchors, image, opaque });
const mesh = buildMesh(shape);
const shoulders = [{ x: 600, y: 300 }, { x: 400, y: 300 }];
const hips = [{ x: 560, y: 620 }, { x: 440, y: 620 }];
const run = (body) => {
  const full = { shoulders, hips: null, elbows: [null, null], ...body };
  return { matrix: placeShirt({ anchors, image, ...full }), points: warpMesh({ mesh, shape, matrix: placeShirt({ anchors, image, ...full }), body: full }) };
};
const average = (points, pick) => {
  const chosen = points.filter((_, index) => pick(mesh.vertices[index]));
  return { x: chosen.reduce((sum, { x }) => sum + x, 0) / chosen.length, y: chosen.reduce((sum, { y }) => sum + y, 0) / chosen.length };
};
const sleeve = (side) => ({ weight, side: own, v }) => weight === 1 && own === side && v < 0.45;

test('nhận ra thân, nách và hai tay áo', () => {
  for (const side of shape.sides) {
    assert.ok(Math.abs(side.torso - 280 / 360) < 0.03, String(side.torso));
    assert.ok(Math.abs(250 + side.armpit * 640 - 380) < 80, String(side.armpit));
    assert.ok(side.sleeve);
  }
  assert.ok(mesh.cells.length > 40 && mesh.cells.length < 180);
});

test('không thấy hông và khuỷu tay thì áo giữ nguyên như khi chưa uốn', () => {
  const { matrix, points } = run({});
  points.forEach((point, index) => {
    const { x, y } = mesh.vertices[index];
    assert.ok(Math.abs(point.x - (matrix.a * x + matrix.c * y + matrix.e)) < 1e-6 && Math.abs(point.y - (matrix.b * x + matrix.d * y + matrix.f)) < 1e-6);
  });
});

test('giơ tay ngang thì tay áo nâng lên và đưa ra ngoài, thân áo đứng yên', () => {
  const rest = run({}).points;
  const raised = run({ elbows: [{ x: 760, y: 300 }, { x: 240, y: 300 }] }).points;
  for (const side of [0, 1]) {
    const [before, after] = [average(rest, sleeve(side)), average(raised, sleeve(side))];
    assert.ok(after.y < before.y - 10, 'tay áo phải nâng lên');
    assert.ok(side ? after.x > before.x : after.x < before.x, 'tay áo phải đưa ra ngoài');
  }
  mesh.vertices.forEach(({ weight }, index) => { if (!weight) assert.deepEqual(raised[index], rest[index]); });
});

test('chỉ giơ một tay thì chỉ tay áo bên đó xoay, đảo thứ tự hai vai vẫn đúng bên', () => {
  const rest = run({}).points;
  const one = run({ elbows: [{ x: 760, y: 300 }, null] }).points;
  const swapped = run({ shoulders: [...shoulders].reverse(), elbows: [null, { x: 760, y: 300 }] }).points;
  assert.deepEqual(swapped, one);
  assert.deepEqual(average(one, sleeve(0)), average(rest, sleeve(0)));
  assert.ok(average(one, sleeve(1)).y < average(rest, sleeve(1)).y);
});

test('hông lệch sang bên thì gấu áo đi theo, vai áo đứng yên', () => {
  const hem = ({ v, weight }) => !weight && v > 0.9;
  const collar = ({ v, weight }) => !weight && v <= 0;
  const straight = run({ hips }).points;
  const leaning = run({ hips: hips.map(({ x, y }) => ({ x: x + 40, y })) }).points;
  assert.ok(Math.abs(average(leaning, hem).x - average(straight, hem).x - 40) < 4);
  assert.ok(Math.abs(average(leaning, collar).x - average(straight, collar).x) < 1e-6);
});

test('ảnh không có dáng áo thì trả về null', () => {
  assert.equal(readShirt({ anchors, image, opaque: () => true }), null);
  assert.equal(readShirt({ anchors, image, opaque: () => false }), null);
});
