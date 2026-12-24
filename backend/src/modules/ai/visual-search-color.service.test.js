import assert from 'node:assert/strict';
import sharp from 'sharp';
import test from 'node:test';

import {
  colorHistogramSimilarity,
  createColorHistogram,
} from './visual-search-color.service.js';

async function createSolidImage(red, green, blue) {
  return sharp({
    create: {
      width: 64,
      height: 64,
      channels: 3,
      background: { r: red, g: green, b: blue },
    },
  }).png().toBuffer();
}

test('color histogram distinguishes strongly different jersey colors', async () => {
  const red = await createColorHistogram(await createSolidImage(220, 25, 35));
  const blue = await createColorHistogram(await createSolidImage(25, 55, 220));
  const redAgain = await createColorHistogram(await createSolidImage(190, 20, 30));

  assert.ok(colorHistogramSimilarity(red, redAgain) > 0.95);
  assert.ok(colorHistogramSimilarity(red, blue) < 0.05);
});

test('color histogram captures neutral jersey colors', async () => {
  const black = await createColorHistogram(await createSolidImage(15, 15, 15));
  const white = await createColorHistogram(await createSolidImage(245, 245, 245));

  assert.ok(colorHistogramSimilarity(black, white) < 0.05);
});
