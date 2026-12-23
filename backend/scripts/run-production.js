
const requiredEnvironmentVariables = [
  'DATABASE_URL',
  'SESSION_SECRET',
  'FRONTEND_URL',
];

process.env.NODE_ENV = 'production';

const missingVariables = requiredEnvironmentVariables.filter(
  (key) => !process.env[key]?.trim()
);

if (missingVariables.length > 0) {
  console.error(
    `Production startup blocked. Missing environment variables: ${missingVariables.join(', ')}`
  );
  process.exitCode = 1;
} else {
  try {
    await import('../src/server.js');
  } catch (error) {
    console.error('Backend startup failed.', {
      errorName: typeof error?.name === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(error.name) ? error.name : 'Error',
      errorCode: typeof error?.code === 'string'
        && /^[A-Z0-9_]{1,80}$/.test(error.code)
        ? error.code
        : 'UNKNOWN',
    });
    process.exitCode = 1;
  }
}
