
import { spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import {
  assertPrismaDevelopmentConfirmation,
  DEVELOPMENT_DATABASE_IDENTITY,
  DEVELOPMENT_SHADOW_DATABASE_IDENTITY,
  loadDevelopmentEnvironment,
} from '../src/config/development-environment.js';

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

const backendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const RESET_CONFIRMATION = 'RESET nnkb_football_shop_dev';

const actions = {
  generate: ['generate'],
  validate: ['validate'],
  status: ['migrate', 'status'],
  migrate: ['migrate', 'dev'],
  reset: ['migrate', 'reset'],
};

async function askConfirmation(message) {
  if (!process.stdin.isTTY) {
    throw new Error(
      'Prisma development commands require an interactive terminal for database confirmation.'
    );
  }

  const prompt = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    return await prompt.question(message);
  } finally {
    prompt.close();
  }
}

async function confirmDatabaseIdentity(identity, shadowDatabaseRequired) {
  const shadowNotice = shadowDatabaseRequired
    ? ` The shadow database (${DEVELOPMENT_SHADOW_DATABASE_IDENTITY}) will be reset.`
    : '';

  const answer = await askConfirmation(
    `Type the exact development database identity (${identity}) to continue.${shadowNotice} `
  );

  assertPrismaDevelopmentConfirmation(identity, answer);
}

async function confirmDatabaseReset(identity) {
  if (identity !== DEVELOPMENT_DATABASE_IDENTITY) {
    throw new Error('Database reset is restricted to the approved development database.');
  }

  console.warn('\nWARNING: THIS OPERATION WILL DELETE ALL DATA');
  console.warn(`Target database: ${identity}`);
  console.warn('All objects and data in the public schema will be removed.');
  console.warn('Migration files and source code will remain unchanged.');
  console.warn('The official database is not an allowed reset target.\n');

  const answer = await askConfirmation(
    `Type exactly "${RESET_CONFIRMATION}" to authorize the reset: `
  );

  if (answer !== RESET_CONFIRMATION) {
    throw new Error('Database reset cancelled: confirmation did not match.');
  }
}

async function main() {
  const actionName = process.argv[2];
  const prismaArguments = actions[actionName];

  if (!prismaArguments || process.argv.length !== 3) {
    throw new Error('Unknown or invalid Prisma development action.');
  }

  const shadowDatabaseRequired =
    actionName === 'migrate' || actionName === 'status';

  const identity = loadDevelopmentEnvironment({
    requireShadowDatabase: shadowDatabaseRequired,
  });

  await confirmDatabaseIdentity(identity, shadowDatabaseRequired);

  if (actionName === 'reset') {
    await confirmDatabaseReset(identity);
  }

  process.env.NNKB_PRISMA_DEV_CONFIRMATION = identity;

  const prismaCliPath = resolve(
    backendDirectory,
    'node_modules',
    'prisma',
    'build',
    'index.js'
  );

  const result = spawnSync(
    process.execPath,
    [prismaCliPath, ...prismaArguments],
    {
      cwd: backendDirectory,
      env: process.env,
      stdio: 'inherit',
    }
  );

  if (result.error) {
    throw result.error;
  }

  process.exitCode = result.status ?? 1;
}

try {
  await main();
} catch (error) {
  console.error(
    'Prisma development command failed.',
    safeStartupErrorMetadata(error)
  );
  process.exitCode = 1;
}
