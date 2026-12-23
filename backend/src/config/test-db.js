
import { loadDevelopmentEnvironment } from './development-environment.js';

async function testDatabaseConnection() {
  loadDevelopmentEnvironment();
  const prisma = (await import('./prisma.js')).default;

  try {
    await prisma.$queryRaw`SELECT 1 AS connected`;
    console.log('PostgreSQL connection successful!');
  } catch (error) {
    console.error('PostgreSQL connection failed.', {
      errorName: typeof error?.name === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(error.name) ? error.name : 'Error',
      errorCode: typeof error?.code === 'string' && /^[A-Z0-9_]{1,80}$/.test(error.code) ? error.code : 'UNKNOWN',
    });
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

testDatabaseConnection();
