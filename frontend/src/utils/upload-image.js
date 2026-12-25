const MAX_BYTES = 10 * 1024 * 1024;
const MAX_PIXELS = 40_000_000;
/** Khi phải nén lại thì cạnh dài không quá mức này, đủ nét cho trang sản phẩm. */
const MAX_EDGE = 3000;
const EXTENSIONS = { 'image/jpeg': /\.jpe?g$/i, 'image/png': /\.png$/i };

/** Loại ảnh thật theo nội dung file, vì đuôi file tải từ web hay bị sai. */
async function readType(file) {
  const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if ([0x89, 0x50, 0x4e, 0x47].every((value, index) => bytes[index] === value)) return 'image/png';
  return '';
}

function hasTransparency(context, width, height) {
  const { data } = context.getImageData(0, 0, width, height);
  for (let index = 3; index < data.length; index += 4) if (data[index] < 255) return true;
  return false;
}

/**
 * Đưa ảnh về JPG hoặc PNG dưới 10 MB như backend yêu cầu. Ảnh đã đạt thì giữ nguyên file gốc.
 * Báo lỗi khi trình duyệt không đọc được ảnh.
 */
export async function toUploadImage(file) {
  const type = await readType(file);
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  try {
    if (type && file.type === type && EXTENSIONS[type].test(file.name) && file.size <= MAX_BYTES && width * height <= MAX_PIXELS) return file;
    const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext('2d');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const encode = (format) => new Promise((resolve) => { canvas.toBlob(resolve, format, 0.92); });
    // Nền trong suốt chỉ PNG giữ được. PNG quá nặng thì lót nền trắng rồi lưu JPG.
    let output = type !== 'image/jpeg' && hasTransparency(context, canvas.width, canvas.height) ? await encode('image/png') : null;
    if (!output || output.size > MAX_BYTES) {
      context.globalCompositeOperation = 'destination-over';
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      output = await encode('image/jpeg');
    }
    if (!output || output.size > MAX_BYTES) throw new Error('Ảnh quá nặng.');
    const name = file.name.replace(/\.[^.]*$/, '') || 'anh';
    return new File([output], name + (output.type === 'image/png' ? '.png' : '.jpg'), { type: output.type });
  } finally {
    bitmap.close();
  }
}
