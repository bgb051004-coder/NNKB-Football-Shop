import { loadDevelopmentEnvironment } from '../src/config/development-environment.js';

function safeStartupErrorMetadata(error) {
  return {
    errorName: typeof error?.name === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(error.name)
      ? error.name
      : 'Error',
    errorCode: typeof error?.code === 'string'
      && /^[A-Z0-9_]{1,80}$/.test(error.code)
      ? error.code
      : 'UNKNOWN',
  };
}

try {
  loadDevelopmentEnvironment();
  await import('../src/server.js');
} catch (error) {
  console.error('Development backend startup failed.', safeStartupErrorMetadata(error));
  process.exitCode = 1;
}
