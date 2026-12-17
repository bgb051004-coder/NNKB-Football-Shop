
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
    console.error(error.message || 'Backend could not start.');
    process.exitCode = 1;
  }
}
