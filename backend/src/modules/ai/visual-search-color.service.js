import sharp from 'sharp';

const HISTOGRAM_BINS = 19;
const HUE_BINS = 16;
const IMAGE_SIZE = 32;
/** Spread of the centre weighting, as a share of the image side. */
const CENTER_SPREAD = 0.2;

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
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  if (info.channels !== 4 || data.length < IMAGE_SIZE * IMAGE_SIZE * 4) {
    throw new Error('Unable to extract image color information.');
  }

  const histogram = Array(HISTOGRAM_BINS).fill(0);
  let total = 0;

  for (let offset = 0; offset < data.length; offset += 4) {
    const index = offset / 4;
    const x = (index % info.width) / (info.width - 1) - 0.5;
    const y = Math.floor(index / info.width) / (info.height - 1) - 0.5;
    // The shirt is in the middle and the background at the edges, so the middle
    // counts most. Transparent pixels are never part of the shirt.
    const weight = (data[offset + 3] / 255) * Math.exp(-(x * x + y * y) / (2 * CENTER_SPREAD ** 2));
    if (weight === 0) continue;

    const { hue, saturation, value } = rgbToHsv(data[offset], data[offset + 1], data[offset + 2]);

    // Dark pixels have an unreliable hue, so they count as black.
    if (value < 0.2 || saturation < 0.18) {
      const neutralBin = value < 0.20 ? 16 : value > 0.78 ? 18 : 17;
      histogram[neutralBin] += weight;
    } else {
      // Share each pixel between the two nearest hues, so a small change of light does not move it to another bin.
      const position = (hue / 360) * HUE_BINS - 0.5;
      const lower = Math.floor(position);
      histogram[(lower + HUE_BINS) % HUE_BINS] += weight * (1 - (position - lower));
      histogram[(lower + 1) % HUE_BINS] += weight * (position - lower);
    }
    total += weight;
  }

  if (total === 0) throw new Error('Unable to extract image color information.');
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
