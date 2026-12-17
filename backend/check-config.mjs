
import { loadDevelopmentEnvironment } from './src/config/development-environment.js';

loadDevelopmentEnvironment();
const prisma = (await import('./src/config/prisma.js')).default;
const { getVisualSearchThreshold } = await import('./src/modules/ai/ai.service.js');

try {
  const threshold = await getVisualSearchThreshold();

  console.log('AI Visual Search threshold:', threshold);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
