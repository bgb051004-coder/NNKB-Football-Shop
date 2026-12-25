// Đưa ảnh trong backend/storage/product-photos/<mã sản phẩm>/ lên sản phẩm. Chạy: npm run images:import
// Tên file xếp theo thứ tự, ảnh đầu tiên là ảnh chính. Sản phẩm đã có ảnh thì bỏ qua.
import { readFile, readdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import prisma from '../src/config/prisma.js';
import { deleteStagedImage, deleteStoredImage, finalizeStagedImage, getImagePublicUrl, saveStagedImage } from '../src/services/image-storage.service.js';
import { validateProductImage } from '../src/utils/image-validation.js';
import { PHOTO_DIRECTORY, ensurePhotoFolders } from './seed-store/photo-folders.js';

const MAX_IMAGES = 10;
const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' };

async function storeImage(path, originalname) {
  const buffer = await readFile(path);
  const { extension } = await validateProductImage({ buffer, originalname, mimetype: MIME[extname(originalname).toLowerCase()] });
  const stagedKey = await saveStagedImage(buffer, extension);
  try {
    return await finalizeStagedImage(stagedKey);
  } catch (error) {
    await deleteStagedImage(stagedKey);
    throw error;
  }
}

async function main() {
  const products = await prisma.product.findMany({
    select: { id: true, productCode: true, _count: { select: { images: true } } },
    orderBy: { productCode: 'asc' },
  });
  await ensurePhotoFolders(products.map(({ productCode }) => productCode));
  const folders = new Set(await readdir(PHOTO_DIRECTORY));
  let added = 0;
  let skipped = 0;

  for (const product of products) {
    if (!folders.has(product.productCode)) continue;
    const folder = join(PHOTO_DIRECTORY, product.productCode);
    const files = (await readdir(folder)).filter((name) => !name.startsWith('.')).sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
    if (!files.length) continue;
    if (product._count.images) { skipped += 1; continue; }

    const stored = [];
    try {
      for (const file of files.slice(0, MAX_IMAGES)) stored.push(await storeImage(join(folder, file), file));
      await prisma.productImage.createMany({
        data: stored.map((key, index) => ({
          productId: product.id, imageUrl: getImagePublicUrl(key), isPrimary: index === 0, displayOrder: index, embeddingStatus: 'PENDING',
        })),
      });
      added += stored.length;
    } catch (error) {
      await Promise.all(stored.map((key) => deleteStoredImage(key)));
      console.error(`${product.productCode}: không nạp được ảnh (${error.message})`);
      process.exitCode = 1;
    }
  }
  console.log(`Đã nạp ${added} ảnh. Bỏ qua ${skipped} sản phẩm đã có ảnh.`);
  if (added) console.log('Khởi động lại backend để hệ thống tạo dữ liệu tìm bằng ảnh cho ảnh mới.');
}

main()
  .catch((error) => {
    console.error('Không nạp được ảnh:', error?.message ?? 'Unknown error');
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
