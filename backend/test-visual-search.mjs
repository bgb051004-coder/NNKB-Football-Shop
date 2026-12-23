
import { loadDevelopmentEnvironment } from './src/config/development-environment.js';

loadDevelopmentEnvironment();
const prisma = (await import('./src/config/prisma.js')).default;
const { searchProductsByImage } = await import(
  './src/modules/ai/visual-search.service.js'
);

try {
  // Test vector có đủ 512 chiều.
  // Đây chỉ là vector giả để kiểm tra SQL, không dùng đánh giá AI.
  const testEmbedding = Array(512).fill(0.001);
  const deadlineAt = Date.now() + 30_000;

  const products = await searchProductsByImage(testEmbedding, deadlineAt);

  console.log('Visual Search query executed successfully.');
  console.log('Products found:', products.length);
  console.table(products);
} catch (error) {
  console.error('Visual Search diagnostic failed.', {
    errorName: typeof error?.name === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(error.name) ? error.name : 'Error',
    errorCode: typeof error?.code === 'string' && /^[A-Z0-9_]{1,80}$/.test(error.code) ? error.code : 'UNKNOWN',
  });
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
