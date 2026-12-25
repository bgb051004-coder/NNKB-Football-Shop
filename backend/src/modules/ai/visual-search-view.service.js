import sharp from 'sharp';

const VIEW_SIZE = 512;
/** Share of each side kept by the second view, for photos where the shirt is small or far away. */
const CENTER_SHARE = 0.6;

/**
 * The pictures sent to CLIP for one customer photo: the whole photo, upright and on white,
 * and its middle part. Returns only the original when Sharp cannot read it.
 */
export async function createSearchViews(imageBuffer, original) {
  try {
    const upright = await sharp(imageBuffer, { failOn: 'error' }).rotate().flatten({ background: '#ffffff' }).jpeg({ quality: 92 }).toBuffer({ resolveWithObject: true });
    const { width, height } = upright.info;
    const [cropWidth, cropHeight] = [width, height].map((side) => Math.max(1, Math.round(side * CENTER_SHARE)));
    const resize = { width: VIEW_SIZE, height: VIEW_SIZE, fit: 'inside', withoutEnlargement: true };
    const whole = await sharp(upright.data).resize(resize).jpeg({ quality: 92 }).toBuffer();
    const center = await sharp(upright.data)
      .extract({ left: Math.floor((width - cropWidth) / 2), top: Math.floor((height - cropHeight) / 2), width: cropWidth, height: cropHeight })
      .resize(resize)
      .jpeg({ quality: 92 })
      .toBuffer();
    return [whole, center].map((buffer) => ({ buffer, mimeType: 'image/jpeg', filename: 'query.jpg' }));
  } catch {
    return [{ buffer: imageBuffer, ...original }];
  }
}
