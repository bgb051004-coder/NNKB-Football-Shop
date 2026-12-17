import { spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import {
  assertPrismaDevelopmentConfirmation,
  DEVELOPMENT_SHADOW_DATABASE_IDENTITY,
  loadDevelopmentEnvironment,
} from '../src/config/development-environment.js';

const backendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const actions = {
  generate: ['generate'],
  validate: ['validate'],
  status: ['migrate', 'status'],
  migrate: ['migrate', 'dev'],
};

async function confirmDatabaseIdentity(identity, shadowDatabaseRequired) {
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
    const shadowNotice = shadowDatabaseRequired
      ? ` The shadow database (${DEVELOPMENT_SHADOW_DATABASE_IDENTITY}) will be reset.`
      : '';
    const answer = await prompt.question(
      `Type the exact development database identity (${identity}) to continue.${shadowNotice} `
    );
    assertPrismaDevelopmentConfirmation(identity, answer);
  } finally {
    prompt.close();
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
  process.env.NNKB_PRISMA_DEV_CONFIRMATION = identity;

  const prismaCliPath = resolve(
    backendDirectory,
    'node_modules',
    'prisma',
    'build',
    'index.js'
  );
  const result = spawnSync(process.execPath, [prismaCliPath, ...prismaArguments], {
    cwd: backendDirectory,
    env: process.env,
    stdio: 'inherit',
  });

  if (result.error) {
    throw result.error;
  }

  process.exitCode = result.status ?? 1;
}

try {
  await main();
} catch (error) {
  console.error(error.message || 'Prisma development command could not start safely.');
  process.exitCode = 1;
}
