
import { loadDevelopmentEnvironment } from './development-environment.js';

async function testDatabaseConnection() {
  loadDevelopmentEnvironment();
  const prisma = (await import('./prisma.js')).default;

  try {
    const result = await prisma.$queryRaw`SELECT 1 AS connected`;

    console.log('PostgreSQL connection successful!');
    console.log('Query result:', result);
  } catch (error) {
    console.error('PostgreSQL connection failed!');
    console.error(error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

testDatabaseConnection();
