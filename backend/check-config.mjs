
import { loadDevelopmentEnvironment } from './src/config/development-environment.js';

loadDevelopmentEnvironment();
const prisma = (await import('./src/config/prisma.js')).default;
const { getVisualSearchThreshold } = await import('./src/modules/ai/ai.service.js');

try {
  const threshold = await getVisualSearchThreshold();

  console.log('AI Visual Search threshold:', threshold);
} catch (error) {
  console.error('Could not read AI Visual Search configuration.', {
    errorName: typeof error?.name === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(error.name) ? error.name : 'Error',
    errorCode: typeof error?.code === 'string' && /^[A-Z0-9_]{1,80}$/.test(error.code) ? error.code : 'UNKNOWN',
  });
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
