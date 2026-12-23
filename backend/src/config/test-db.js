
import { loadDevelopmentEnvironment } from './development-environment.js';

async function testDatabaseConnection() {
  loadDevelopmentEnvironment();
  const prisma = (await import('./prisma.js')).default;

  try {
    await prisma.$queryRaw`SELECT 1 AS connected`;
    console.log('PostgreSQL connection successful!');
  } catch (error) {
    console.error('PostgreSQL connection failed.', {
      errorName: error?.name ?? 'Error',
      errorCode: typeof error?.code === 'string' ? error.code : 'UNKNOWN',
    });
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

testDatabaseConnection();
