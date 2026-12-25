import assert from 'node:assert/strict';
import test from 'node:test';
import { SHOULDER_EASE, SHOULDER_LIFT, placeShirt, readBody, smoothBody } from './try-on-geometry.js';

const image = { width: 1000, height: 1200 };
const anchors = { leftShoulder: { x: 80, y: 10 }, rightShoulder: { x: 20, y: 10 }, hem: { x: 50, y: 95 } };
const shoulders = [{ x: 400, y: 200 }, { x: 200, y: 200 }];
// Hai vai người cách nhau 200px, cùng ở độ cao 200.
const top = 200 - 200 * SHOULDER_LIFT;
const half = 100 * SHOULDER_EASE;
const natural = (1020 * 2 * half) / 600;
const apply = (m, x, y) => ({ x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f });
const near = (actual, expected, tolerance = 0.001) => {
  assert.ok(Math.abs(actual.x - expected.x) <= tolerance && Math.abs(actual.y - expected.y) <= tolerance, `${JSON.stringify(actual)} khác ${JSON.stringify(expected)}`);
};

test('giữa vai áo trùng giữa đỉnh vai người và tỉ lệ theo khoảng cách hai vai', () => {
  const m = placeShirt({ anchors, image, shoulders });
  near(apply(m, 500, 120), { x: 300, y: top });
  near(apply(m, 200, 120), { x: 300 - half, y: top });
  near(apply(m, 800, 120), { x: 300 + half, y: top });
  near(apply(m, 500, 1140), { x: 300, y: top + natural });
});

test('khoảng cách vai gấp đôi thì áo to gấp đôi', () => {
  const small = placeShirt({ anchors, image, shoulders });
  const large = placeShirt({ anchors, image, shoulders: [{ x: 600, y: 200 }, { x: 200, y: 200 }] });
  assert.ok(Math.abs(large.a / small.a - 2) < 1e-9 && Math.abs(large.d / small.d - 2) < 1e-9);
});

test('người nghiêng vai thì áo xoay theo, gấu áo vẫn vuông góc với vai', () => {
  const tilted = [{ x: 400, y: 300 }, { x: 200, y: 100 }];
  const m = placeShirt({ anchors, image, shoulders: tilted });
  const middle = apply(m, 500, 120);
  // Nhấc lên theo hướng vuông góc với vai nghiêng.
  near(middle, { x: 300 + 200 * SHOULDER_LIFT, y: 200 - 200 * SHOULDER_LIFT });
  const hem = apply(m, 500, 1140);
  assert.ok(Math.abs((hem.x - middle.x) * 200 + (hem.y - middle.y) * 200) < 1e-6);
  assert.ok(hem.y > middle.y && hem.x < middle.x);
});

test('ảnh áo bị nghiêng được kéo thẳng lại', () => {
  const crooked = { leftShoulder: { x: 80, y: 20 }, rightShoulder: { x: 20, y: 10 }, hem: { x: 45, y: 95 } };
  const m = placeShirt({ anchors: crooked, image, shoulders });
  assert.ok(Math.abs(apply(m, 200, 120).y - top) < 1e-6 && Math.abs(apply(m, 800, 240).y - top) < 1e-6);
});

test('gương lật hay đảo thứ tự hai vai đều cho cùng kết quả và áo không bị ngược', () => {
  const m = placeShirt({ anchors, image, shoulders });
  assert.deepEqual(placeShirt({ anchors, image, shoulders: [...shoulders].reverse() }), m);
  assert.ok(m.a * m.d - m.b * m.c > 0);
});

test('thấy hông thì gấu áo tới ngang hông nhưng chỉ co giãn trong giới hạn', () => {
  const hem = (hipY) => apply(placeShirt({ anchors, image, shoulders, hips: [{ x: 360, y: hipY }, { x: 240, y: hipY }] }), 500, 1140).y;
  assert.ok(Math.abs(hem(560) - (top + (560 - top) * 1.12)) < 1e-6);
  assert.ok(Math.abs(hem(2000) - (top + natural * 1.2)) < 1e-6);
  assert.ok(Math.abs(hem(210) - (top + natural * 0.85)) < 1e-6);
});

test('thiếu dữ liệu hoặc hai vai chồng lên nhau thì không ghép', () => {
  assert.equal(placeShirt({ anchors: null, image, shoulders }), null);
  assert.equal(placeShirt({ anchors, image: { width: 0, height: 0 }, shoulders }), null);
  assert.equal(placeShirt({ anchors, image, shoulders: null }), null);
  assert.equal(placeShirt({ anchors, image, shoulders: [{ x: 200, y: 200 }, { x: 203, y: 200 }] }), null);
  assert.equal(placeShirt({ anchors: { ...anchors, hem: { x: 50, y: 5 } }, image, shoulders }), null);
});

test('đọc điểm 11 và 12 của MediaPipe, lật gương khi cần', () => {
  const landmarks = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
  landmarks[11] = { x: 0.6, y: 0.3, visibility: 0.9 };
  landmarks[12] = { x: 0.4, y: 0.3, visibility: 0.9 };
  const size = { width: 1000, height: 500 };
  assert.deepEqual(readBody(landmarks, size), { shoulders: [{ x: 600, y: 150 }, { x: 400, y: 150 }], hips: null, elbows: [null, null] });
  assert.deepEqual(readBody(landmarks, size, true).shoulders, [{ x: 400, y: 150 }, { x: 600, y: 150 }]);
  landmarks[12].visibility = 0.2;
  assert.equal(readBody(landmarks, size), null);
  assert.equal(readBody(undefined, size), null);
});

test('làm mượt đi dần tới vị trí mới', () => {
  const at = (x) => ({ shoulders: [{ x, y: 0 }, { x: x + 10, y: 0 }], hips: null, elbows: [null, { x, y: 5 }] });
  assert.equal(smoothBody(null, at(5)).shoulders[0].x, 5);
  assert.equal(smoothBody(at(0), at(10), 0.5).shoulders[0].x, 5);
});
