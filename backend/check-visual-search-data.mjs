import { loadDevelopmentEnvironment } from './src/config/development-environment.js';

loadDevelopmentEnvironment();
const prisma = (await import('./src/config/prisma.js')).default;

try {
  const rows = await prisma.$queryRaw`
    SELECT
      (SELECT COUNT(*) FROM products) AS total_products,
      (SELECT COUNT(*) FROM products WHERE status = 'ACTIVE') AS active_products,
      (SELECT COUNT(*) FROM product_images) AS total_images,
      (
        SELECT COUNT(*)
        FROM product_images
        WHERE embedding_status = 'SUCCESS'
      ) AS successful_images,
      (
        SELECT COUNT(*)
        FROM product_image_embeddings
        WHERE embedding IS NOT NULL
      ) AS available_embeddings;
  `;

  console.table(rows);
} catch (error) {
  console.error('Could not inspect Visual Search data.', {
    errorName: typeof error?.name === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(error.name) ? error.name : 'Error',
    errorCode: typeof error?.code === 'string' && /^[A-Z0-9_]{1,80}$/.test(error.code) ? error.code : 'UNKNOWN',
  });
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}