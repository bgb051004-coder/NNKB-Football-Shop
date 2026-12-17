import { loadDevelopmentEnvironment } from '../src/config/development-environment.js';

try {
  loadDevelopmentEnvironment();
  await import('../src/server.js');
} catch (error) {
  console.error(error.message || 'Development backend could not start safely.');
  process.exitCode = 1;
}
