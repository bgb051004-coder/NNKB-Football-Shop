import sharp from 'sharp';

const HISTOGRAM_BINS = 19;
const HUE_BINS = 16;
const IMAGE_SIZE = 32;

function rgbToHsv(red, green, blue) {
  const r = red / 255;
  const g = green / 255;
  const b = blue / 255;
  const maximum = Math.max(r, g, b);
  const minimum = Math.min(r, g, b);
  const delta = maximum - minimum;

  let hue = 0;
  if (delta > 0) {
    if (maximum === r) hue = ((g - b) / delta) % 6;
    else if (maximum === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
    hue = (hue * 60 + 360) % 360;
  }

  return {
    hue,
    saturation: maximum === 0 ? 0 : delta / maximum,
    value: maximum,
  };
}

/**
 * Build a compact HSV histogram from the centered product area.
 * Hue bins distinguish chromatic colors; three additional bins preserve
 * black, gray and white jersey information.
 */
export async function createColorHistogram(imageBuffer) {
  if (!Buffer.isBuffer(imageBuffer) || imageBuffer.length === 0) {
    throw new Error('A non-empty image buffer is required.');
  }

  const { data, info } = await sharp(imageBuffer, { failOn: 'error' })
    .rotate()
    .resize(IMAGE_SIZE, IMAGE_SIZE, {
      fit: 'cover',
      position: 'centre',
    })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  if (info.channels < 3 || data.length < IMAGE_SIZE * IMAGE_SIZE * 3) {
    throw new Error('Unable to extract image color information.');
  }

  const histogram = Array(HISTOGRAM_BINS).fill(0);
  const pixelCount = info.width * info.height;

  for (let offset = 0; offset < data.length; offset += info.channels) {
    const { hue, saturation, value } = rgbToHsv(
      data[offset],
      data[offset + 1],
      data[offset + 2],
    );

    if (saturation < 0.18) {
      const neutralBin = value < 0.20 ? 16 : value > 0.78 ? 18 : 17;
      histogram[neutralBin] += 1;
    } else {
      const hueBin = Math.min(
        HUE_BINS - 1,
        Math.floor((hue / 360) * HUE_BINS),
      );
      histogram[hueBin] += 1;
    }
  }

  const total = histogram.reduce((sum, value) => sum + value, 0) || pixelCount;
  return histogram.map((value) => value / total);
}

export function colorHistogramSimilarity(first, second) {
  if (
    !Array.isArray(first)
    || !Array.isArray(second)
    || first.length !== HISTOGRAM_BINS
    || second.length !== HISTOGRAM_BINS
  ) {
    throw new Error('Invalid color histogram.');
  }

  return first.reduce(
    (score, value, index) => score + Math.min(value, second[index]),
    0,
  );
}
