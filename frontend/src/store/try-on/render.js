import { placeShirt } from '../../utils/try-on-geometry';
import { buildMesh, readShirt, warpMesh } from '../../utils/try-on-warp';

const TEXTURE_EDGE = 800;
const LIGHT_WIDTH = 96;
const SEAM_OVERLAP = 0.8;
const newCanvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });

/** Chuẩn bị một áo: thu nhỏ, tìm tay áo, tô tối nhẹ hai bên sườn cho có khối. image phải tải với crossOrigin. */
export function prepareShirt(image, anchors) {
  const scale = Math.min(1, TEXTURE_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
  const size = { width: Math.round(image.naturalWidth * scale), height: Math.round(image.naturalHeight * scale) };
  const texture = newCanvas(size.width, size.height);
  const context = texture.getContext('2d');
  context.drawImage(image, 0, 0, size.width, size.height);
  const shirt = { texture, image: size, anchors, shape: null, mesh: null };
  const { data } = context.getImageData(0, 0, size.width, size.height);
  const opaque = (x, y) => x >= 0 && y >= 0 && x < size.width && y < size.height && data[(Math.floor(y) * size.width + Math.floor(x)) * 4 + 3] > 40;
  const shape = readShirt({ anchors, image: size, opaque });
  if (!shape) return shirt;

  const [left, right] = shape.sides.map(({ torso }) => torso);
  const [from, to] = [shape.axes.at(-1.5 * left, 0.5), shape.axes.at(1.5 * right, 0.5)];
  const sides = context.createLinearGradient(from.x, from.y, to.x, to.y);
  // Tối nhất ở đường sườn (1/6 và 5/6 của dải), nhạt dần vào giữa và ra tay áo.
  for (const [stop, alpha] of [[0, 0], [0.13, 0.06], [1 / 6, 0.26], [0.3, 0.04], [0.42, 0], [0.58, 0], [0.7, 0.04], [5 / 6, 0.26], [0.87, 0.06], [1, 0]]) sides.addColorStop(stop, `rgb(0 0 0 / ${alpha})`);
  context.globalCompositeOperation = 'source-atop';
  context.fillStyle = sides;
  context.fillRect(0, 0, size.width, size.height);
  return { ...shirt, shape, mesh: buildMesh(shape) };
}

/** Vẽ một tam giác của ảnh áo vào vị trí mới. Nới mép ra một chút để không lộ đường nối. */
function drawTriangle(context, texture, source, target) {
  const [s0, s1, s2] = source;
  const [t0, t1, t2] = target;
  const area = (s1.x - s0.x) * (s2.y - s0.y) - (s2.x - s0.x) * (s1.y - s0.y);
  if (Math.abs(area) < 1e-6) return;
  const solve = (key) => {
    const [d1, d2] = [t1[key] - t0[key], t2[key] - t0[key]];
    const x = (d1 * (s2.y - s0.y) - d2 * (s1.y - s0.y)) / area;
    const y = (d2 * (s1.x - s0.x) - d1 * (s2.x - s0.x)) / area;
    return [x, y, t0[key] - x * s0.x - y * s0.y];
  };
  const [a, c, e] = solve('x');
  const [b, d, f] = solve('y');
  const turn = Math.sign((t1.x - t0.x) * (t2.y - t0.y) - (t2.x - t0.x) * (t1.y - t0.y)) || 1;
  // Pháp tuyến hướng ra ngoài của ba cạnh, dùng để đẩy từng cạnh ra đều nhau kể cả khi tam giác rất dẹt.
  const normals = target.map((point, index) => {
    const next = target[(index + 1) % 3];
    const size = Math.hypot(next.x - point.x, next.y - point.y) || 1;
    return { x: (turn * (next.y - point.y)) / size, y: (-turn * (next.x - point.x)) / size };
  });
  context.save();
  context.beginPath();
  target.forEach((point, index) => {
    const [before, after] = [normals[(index + 2) % 3], normals[index]];
    const grow = SEAM_OVERLAP / Math.max(0.25, 1 + before.x * after.x + before.y * after.y);
    context.lineTo(point.x + (before.x + after.x) * grow, point.y + (before.y + after.y) * grow);
  });
  context.closePath();
  context.clip();
  context.setTransform(a, b, c, d, e, f);
  context.drawImage(texture, 0, 0);
  context.restore();
}

/** Trung bình trong ô vuông cạnh 2 * radius + 1, chạy ngang rồi dọc. */
function blur(values, width, height, radius) {
  let input = values;
  for (const [length, count, step, stride] of [[width, height, 1, width], [height, width, width, 1]]) {
    const output = new Float32Array(input.length);
    for (let line = 0; line < count; line += 1) {
      const start = line * stride;
      let sum = 0;
      for (let index = -radius; index < length; index += 1) {
        if (index + radius < length) sum += input[start + (index + radius) * step];
        if (index - radius - 1 >= 0) sum -= input[start + (index - radius - 1) * step];
        if (index >= 0) output[start + index * step] = sum / (2 * radius + 1);
      }
    }
    input = output;
  }
  return input;
}

/** Bộ vẽ áo. Canvas phụ giữ một phần hình của khách nên phải gọi clear() khi xong. */
export function createShirtRenderer() {
  const layer = newCanvas(0, 0);
  const light = newCanvas(0, 0);
  const layerContext = layer.getContext('2d');
  const lightContext = light.getContext('2d', { willReadFrequently: true });

  /** Lấy chỗ sáng, chỗ tối trên thân người rồi phủ lên áo. So với vùng xung quanh nên áo khách đang mặc màu gì cũng được. */
  function applyLight(picture, mirrored, body) {
    const width = LIGHT_WIDTH;
    const height = Math.max(1, Math.round((layer.height / layer.width) * width));
    if (light.width !== width || light.height !== height) [light.width, light.height] = [width, height];
    lightContext.setTransform(mirrored ? -1 : 1, 0, 0, 1, mirrored ? width : 0, 0);
    lightContext.drawImage(picture, 0, 0, width, height);
    lightContext.resetTransform();
    const frame = lightContext.getImageData(0, 0, width, height);
    const scale = width / layer.width;
    const [s0, s1] = body.shoulders.map(({ x, y }) => ({ x: x * scale, y: y * scale }));
    const shoulderWidth = Math.hypot(s1.x - s0.x, s1.y - s0.y);
    const top = { x: (s0.x + s1.x) / 2, y: (s0.y + s1.y) / 2 };
    const bottom = body.hips
      ? { x: ((body.hips[0].x + body.hips[1].x) / 2) * scale, y: ((body.hips[0].y + body.hips[1].y) / 2) * scale }
      : { x: top.x, y: top.y + shoulderWidth * 1.5 };
    const drop = Math.max(1, (bottom.x - top.x) ** 2 + (bottom.y - top.y) ** 2);

    const mask = new Float32Array(width * height);
    const masked = new Float32Array(width * height);
    let scene = 0;
    for (let index = 0; index < mask.length; index += 1) {
      const [x, y] = [index % width, Math.floor(index / width)];
      const value = 0.299 * frame.data[index * 4] + 0.587 * frame.data[index * 4 + 1] + 0.114 * frame.data[index * 4 + 2];
      scene += value;
      const down = ((x - top.x) * (bottom.x - top.x) + (y - top.y) * (bottom.y - top.y)) / drop;
      const across = Math.abs(x - top.x - (bottom.x - top.x) * down);
      if (down > 0.05 && down < 1.05 && across < shoulderWidth * 0.48) { mask[index] = 1; masked[index] = value; }
    }
    const wide = Math.max(2, Math.round(shoulderWidth * 0.3));
    const [nearLight, nearMask, wideLight, wideMask] = [blur(masked, width, height, 1), blur(mask, width, height, 1), blur(masked, width, height, wide), blur(mask, width, height, wide)];
    for (let index = 0; index < mask.length; index += 1) {
      const edge = nearMask[index];
      const change = edge > 0.3 && wideMask[index] > 0 ? ((nearLight[index] / edge + 30) / (wideLight[index] / wideMask[index] + 30) - 1) * edge * edge : 0;
      frame.data.fill(change > 0 ? 255 : 0, index * 4, index * 4 + 3);
      frame.data[index * 4 + 3] = 255 * (change > 0 ? Math.min(0.15, change * 0.35) : Math.min(0.28, -change * 0.6));
    }
    lightContext.putImageData(frame, 0, 0);

    layerContext.globalCompositeOperation = 'source-atop';
    layerContext.drawImage(light, 0, 0, layer.width, layer.height);
    // Phòng tối thì áo cũng tối theo.
    const dim = 1 - Math.min(1, Math.max(0.65, 0.55 + scene / mask.length / 280));
    layerContext.fillStyle = `rgb(0 0 0 / ${dim})`;
    layerContext.fillRect(0, 0, layer.width, layer.height);
    layerContext.globalCompositeOperation = 'source-over';
  }

  return {
    draw({ canvas, context, picture, mirrored, shirt, body }) {
      const matrix = placeShirt({ anchors: shirt.anchors, image: shirt.image, ...body });
      if (!matrix) return;
      if (layer.width !== canvas.width || layer.height !== canvas.height) [layer.width, layer.height] = [canvas.width, canvas.height];
      else layerContext.clearRect(0, 0, layer.width, layer.height);
      if (shirt.mesh) {
        const { vertices, cells } = shirt.mesh;
        const points = warpMesh({ mesh: shirt.mesh, shape: shirt.shape, matrix, body });
        for (const [a, b, c, d] of cells) {
          for (const triangle of [[a, b, c], [a, c, d]]) drawTriangle(layerContext, shirt.texture, triangle.map((index) => vertices[index]), triangle.map((index) => points[index]));
        }
      } else {
        layerContext.setTransform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f);
        layerContext.drawImage(shirt.texture, 0, 0);
        layerContext.resetTransform();
      }
      applyLight(picture, mirrored, body);
      context.drawImage(layer, 0, 0);
    },
    clear() {
      for (const canvas of [layer, light]) [canvas.width, canvas.height] = [0, 0];
    },
  };
}
