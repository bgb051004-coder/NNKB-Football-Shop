import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'dotenv';

export const DEVELOPMENT_DATABASE_IDENTITY =
  'localhost:5433/nnkb_football_shop_dev';
export const DEVELOPMENT_SHADOW_DATABASE_IDENTITY =
  'localhost:5433/nnkb_football_shop_dev_shadow';
export const DEVELOPMENT_DATABASE_USERNAME = 'nnkb_dev_user';

const backendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const DEVELOPMENT_ENV_PATH = resolve(backendDirectory, '.env.development');
const environmentKeys = [
  'DATABASE_URL',
  'SHADOW_DATABASE_URL',
  'PORT',
  'SESSION_SECRET',
  'AI_SERVICE_URL',
  'AI_SERVICE_INTERNAL_KEY',
  'FRONTEND_URL',
  'ADMIN_PROVISION_ALLOWED_DATABASES',
  'BANK_BIN',
  'BANK_ACCOUNT_NUMBER',
  'BANK_ACCOUNT_NAME',
  'SMTP_HOST',
  'SMTP_PORT',
  'SMTP_USER',
  'SMTP_PASSWORD',
  'MAIL_FROM',
];

export function getDatabaseIdentity(databaseUrl, variableName = 'DATABASE_URL') {
  const label = `Development ${variableName}`;
  let url;

  try {
    url = new URL(databaseUrl);
  } catch {
    throw new Error(`${label} is missing or invalid.`);
  }

  if (!['postgres:', 'postgresql:'].includes(url.protocol.toLowerCase())) {
    throw new Error(`${label} must use PostgreSQL.`);
  }

  let databaseName;
  try {
    databaseName = decodeURIComponent(url.pathname.slice(1));
  } catch {
    throw new Error(`${label} has an invalid database name.`);
  }

  if (!url.hostname || !databaseName || url.pathname.slice(1).includes('/')) {
    throw new Error(`${label} must identify a database.`);
  }

  const queryEntries = [...url.searchParams.entries()];
  if (
    queryEntries.some(([key, value]) => key !== 'schema' || value !== 'public')
    || queryEntries.filter(([key]) => key === 'schema').length > 1
    || url.hash
  ) {
    throw new Error(`${label} contains unsupported URL options.`);
  }

  const host = url.hostname.toLowerCase();
  const port = url.port || '5432';
  return `${host}:${port}/${encodeURIComponent(databaseName)}`;
}

function assertDevelopmentDatabaseTarget(databaseUrl, expectedIdentity, variableName) {
  const label = `Development ${variableName}`;
  const identity = getDatabaseIdentity(databaseUrl, variableName);
  if (identity !== expectedIdentity) {
    throw new Error(
      `${label} must target ${expectedIdentity}.`
    );
  }

  const url = new URL(databaseUrl);
  let username;
  try {
    username = decodeURIComponent(url.username);
  } catch {
    throw new Error(`${label} has an invalid username.`);
  }

  if (username !== DEVELOPMENT_DATABASE_USERNAME) {
    throw new Error(
      `${label} username must be nnkb_dev_user.`
    );
  }

  if (url.port !== '5433' || url.hostname.toLowerCase() !== 'localhost') {
    throw new Error(
      `${label} host and port must be localhost:5433.`
    );
  }

  return identity;
}

export function assertDevelopmentDatabaseUrl(databaseUrl) {
  return assertDevelopmentDatabaseTarget(
    databaseUrl,
    DEVELOPMENT_DATABASE_IDENTITY,
    'DATABASE_URL'
  );
}

export function assertDevelopmentShadowDatabaseUrl(shadowDatabaseUrl) {
  return assertDevelopmentDatabaseTarget(
    shadowDatabaseUrl,
    DEVELOPMENT_SHADOW_DATABASE_IDENTITY,
    'SHADOW_DATABASE_URL'
  );
}

export function assertDevelopmentDatabaseConfiguration(
  databaseUrl,
  shadowDatabaseUrl,
  { requireShadowDatabase = false } = {}
) {
  const identity = assertDevelopmentDatabaseUrl(databaseUrl);
  if (shadowDatabaseUrl === undefined) {
    if (requireShadowDatabase) {
      throw new Error(
        'Prisma migration requires SHADOW_DATABASE_URL.'
      );
    }
    return identity;
  }

  const shadowCandidateIdentity = getDatabaseIdentity(
    shadowDatabaseUrl,
    'SHADOW_DATABASE_URL'
  );
  if (identity === shadowCandidateIdentity) {
    throw new Error(
      'Development and shadow database URLs must identify different databases.'
    );
  }

  assertDevelopmentShadowDatabaseUrl(shadowDatabaseUrl);
  return identity;
}

export function assertDevelopmentProvisionAllowlist(allowlistValue, identity) {
  let allowlist;
  try {
    allowlist = JSON.parse(allowlistValue);
  } catch {
    throw new Error(
      'Development Admin provisioning requires a JSON database allowlist.'
    );
  }

  if (
    !Array.isArray(allowlist)
    || allowlist.length !== 1
    || allowlist[0] !== DEVELOPMENT_DATABASE_IDENTITY
    || identity !== DEVELOPMENT_DATABASE_IDENTITY
  ) {
    throw new Error(
      'Development Admin provisioning allowlist must contain only the approved development database.'
    );
  }

  return identity;
}

export function assertPrismaDevelopmentConfirmation(identity, confirmation) {
  if (confirmation !== identity) {
    throw new Error(
      'Prisma development command requires interactive confirmation of the database identity.'
    );
  }
}

export function loadDevelopmentEnvironment({
  env = process.env,
  envFile = DEVELOPMENT_ENV_PATH,
  requireShadowDatabase = false,
} = {}) {
  let contents;
  try {
    contents = readFileSync(envFile, 'utf8');
  } catch {
    throw new Error(
      'Development environment file is missing or unreadable. Create backend/.env.development from its example.'
    );
  }

  const values = parse(contents);
  if (!values.DATABASE_URL) {
    throw new Error(
      'Development environment file must define DATABASE_URL.'
    );
  }

  for (const key of environmentKeys) {
    delete env[key];
  }
  for (const [key, value] of Object.entries(values)) {
    env[key] = value;
  }
  env.NODE_ENV = 'development';

  return assertDevelopmentDatabaseConfiguration(
    env.DATABASE_URL,
    env.SHADOW_DATABASE_URL,
    { requireShadowDatabase }
  );
}
