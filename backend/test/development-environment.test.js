import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import {
  assertDevelopmentDatabaseConfiguration,
  assertDevelopmentDatabaseUrl,
  assertDevelopmentShadowDatabaseUrl,
  assertDevelopmentProvisionAllowlist,
  assertPrismaDevelopmentConfirmation,
  DEVELOPMENT_DATABASE_IDENTITY,
  DEVELOPMENT_DATABASE_USERNAME,
  DEVELOPMENT_SHADOW_DATABASE_IDENTITY,
  DEVELOPMENT_ENV_PATH,
  getDatabaseIdentity,
  loadDevelopmentEnvironment,
} from '../src/config/development-environment.js';

const validUrl =
  'postgresql://nnkb_dev_user:placeholder@localhost:5433/nnkb_football_shop_dev?schema=public';
const validShadowUrl =
  'postgresql://nnkb_dev_user:placeholder@localhost:5433/nnkb_football_shop_dev_shadow?schema=public';

test('invalid database URLs identify the correct variable without exposing URL contents', () => {
  const invalidMainUrl = 'postgresql://fake-main-user:fake-main-password@';
  const invalidShadowUrl = 'postgresql://fake-shadow-user:fake-shadow-password@';

  assert.throws(
    () => assertDevelopmentDatabaseUrl(invalidMainUrl),
    (error) => {
      assert.match(error.message, /Development DATABASE_URL/);
      assert.equal(error.message.includes(invalidMainUrl), false);
      assert.equal(error.message.includes('fake-main-password'), false);
      return true;
    }
  );
  assert.throws(
    () => assertDevelopmentShadowDatabaseUrl(invalidShadowUrl),
    (error) => {
      assert.match(error.message, /Development SHADOW_DATABASE_URL/);
      assert.equal(error.message.includes(invalidShadowUrl), false);
      assert.equal(error.message.includes('fake-shadow-password'), false);
      return true;
    }
  );
});

test('development database identity accepts only the approved local target', () => {
  assert.equal(getDatabaseIdentity(validUrl), DEVELOPMENT_DATABASE_IDENTITY);
  assert.equal(assertDevelopmentDatabaseUrl(validUrl), DEVELOPMENT_DATABASE_IDENTITY);

  for (const invalidUrl of [
    'postgresql://user:pass@localhost:5433/nnkb_football_shop',
    'postgresql://user:pass@remote.example:5433/nnkb_football_shop_dev',
    'postgresql://user:pass@localhost:5432/nnkb_football_shop_dev',
    'postgresql://user:pass@localhost:5433/nnkb_football_shop_dev?host=remote.example',
    'postgresql://user:pass@localhost:5433/nnkb_football_shop_dev?schema=other',
  ]) {
    assert.throws(() => assertDevelopmentDatabaseUrl(invalidUrl));
  }

  assert.throws(
    () => assertDevelopmentDatabaseUrl(
      'postgresql://nnkb_user:placeholder@localhost:5433/nnkb_football_shop_dev?schema=public'
    ),
    /username must be nnkb_dev_user/
  );
  assert.equal(DEVELOPMENT_DATABASE_USERNAME, 'nnkb_dev_user');
});

test('shadow database URL accepts only its approved identity and username', () => {
  assert.equal(
    assertDevelopmentShadowDatabaseUrl(validShadowUrl),
    DEVELOPMENT_SHADOW_DATABASE_IDENTITY
  );
  assert.throws(
    () => assertDevelopmentShadowDatabaseUrl(
      'postgresql://nnkb_user:placeholder@localhost:5433/nnkb_football_shop_dev_shadow?schema=public'
    ),
    /SHADOW_DATABASE_URL username must be nnkb_dev_user/
  );
  assert.throws(
    () => assertDevelopmentShadowDatabaseUrl(
      'postgresql://nnkb_dev_user:placeholder@localhost:5433/nnkb_football_shop_dev?schema=public'
    ),
    /SHADOW_DATABASE_URL must target/
  );
  assert.throws(
    () => assertDevelopmentShadowDatabaseUrl(
      `${validShadowUrl}&sslmode=require`
    ),
    /unsupported URL options/
  );
});

test('development database URLs accept the approved targets without query strings', () => {
  const mainUrl =
    'postgresql://nnkb_dev_user:placeholder@localhost:5433/nnkb_football_shop_dev';
  const shadowUrl =
    'postgresql://nnkb_dev_user:placeholder@localhost:5433/nnkb_football_shop_dev_shadow';

  assert.equal(
    assertDevelopmentDatabaseUrl(mainUrl),
    DEVELOPMENT_DATABASE_IDENTITY
  );
  assert.equal(
    assertDevelopmentShadowDatabaseUrl(shadowUrl),
    DEVELOPMENT_SHADOW_DATABASE_IDENTITY
  );
  assert.equal(
    assertDevelopmentDatabaseConfiguration(mainUrl, shadowUrl, {
      requireShadowDatabase: true,
    }),
    DEVELOPMENT_DATABASE_IDENTITY
  );
});

test('database configuration allows an optional shadow URL but validates it when supplied', () => {
  assert.equal(
    assertDevelopmentDatabaseConfiguration(validUrl),
    DEVELOPMENT_DATABASE_IDENTITY
  );
  assert.equal(
    assertDevelopmentDatabaseConfiguration(validUrl, validShadowUrl),
    DEVELOPMENT_DATABASE_IDENTITY
  );
  assert.throws(
    () => assertDevelopmentDatabaseConfiguration(validUrl, validUrl),
    /must identify different databases/
  );
  assert.throws(
    () => assertDevelopmentDatabaseConfiguration(validUrl, undefined, {
      requireShadowDatabase: true,
    }),
    /requires SHADOW_DATABASE_URL/
  );
  assert.throws(
    () => assertDevelopmentDatabaseConfiguration(
      validUrl,
      'postgresql://nnkb_user:placeholder@localhost:5433/nnkb_football_shop_dev_shadow?schema=public'
    ),
    /SHADOW_DATABASE_URL username must be nnkb_dev_user/
  );
  assert.throws(
    () => assertDevelopmentDatabaseConfiguration(
      validUrl,
      'postgresql://nnkb_dev_user:placeholder@localhost:5433/nnkb_football_shop?schema=public'
    ),
    /SHADOW_DATABASE_URL must target/
  );
});

test('development provisioning allowlist accepts only the approved target', () => {
  const allowlist = JSON.stringify([DEVELOPMENT_DATABASE_IDENTITY]);
  assert.equal(
    assertDevelopmentProvisionAllowlist(allowlist, DEVELOPMENT_DATABASE_IDENTITY),
    DEVELOPMENT_DATABASE_IDENTITY
  );
  assert.throws(() => assertDevelopmentProvisionAllowlist(undefined, DEVELOPMENT_DATABASE_IDENTITY));
  assert.throws(() => assertDevelopmentProvisionAllowlist(
    JSON.stringify([
      DEVELOPMENT_DATABASE_IDENTITY,
      'localhost:5433/nnkb_football_shop',
    ]),
    DEVELOPMENT_DATABASE_IDENTITY
  ));
});

test('Prisma commands require exact development database confirmation', () => {
  assert.doesNotThrow(() => assertPrismaDevelopmentConfirmation(
    DEVELOPMENT_DATABASE_IDENTITY,
    DEVELOPMENT_DATABASE_IDENTITY
  ));
  assert.throws(() => assertPrismaDevelopmentConfirmation(
    DEVELOPMENT_DATABASE_IDENTITY,
    'localhost:5433/nnkb_football_shop'
  ));
});

test('development environment file overrides shell DATABASE_URL and NODE_ENV', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'nnkb-dev-env-'));
  const envFile = join(directory, '.env.development');
  const env = {
    DATABASE_URL: 'postgresql://prod-user:secret@localhost:5433/nnkb_football_shop',
    NODE_ENV: 'production',
    PORT: '9000',
    SESSION_SECRET: 'do-not-fall-back-to-shell-secret',
  };

  try {
    await writeFile(
      envFile,
      [
        `DATABASE_URL="${validUrl}"`,
        `SHADOW_DATABASE_URL="${validShadowUrl}"`,
        'NODE_ENV=test',
        'PORT=5000',
      ].join('\n'),
      'utf8'
    );

    const identity = loadDevelopmentEnvironment({ env, envFile });

    assert.equal(identity, DEVELOPMENT_DATABASE_IDENTITY);
    assert.equal(env.DATABASE_URL, validUrl);
    assert.equal(env.SHADOW_DATABASE_URL, validShadowUrl);
    assert.equal(env.NODE_ENV, 'development');
    assert.equal(env.PORT, '5000');
    assert.equal('SESSION_SECRET' in env, false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('development environment does not require shadow URL except for migration mode', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'nnkb-dev-env-'));
  const envFile = join(directory, '.env.development');
  const env = {
    SHADOW_DATABASE_URL:
      'postgresql://nnkb_dev_user:placeholder@localhost:5433/nnkb_football_shop?schema=public',
  };

  try {
    await writeFile(envFile, `DATABASE_URL="${validUrl}"`, 'utf8');

    assert.equal(
      loadDevelopmentEnvironment({ env, envFile }),
      DEVELOPMENT_DATABASE_IDENTITY
    );
    assert.equal('SHADOW_DATABASE_URL' in env, false);

    assert.throws(
      () => loadDevelopmentEnvironment({
        env: {},
        envFile,
        requireShadowDatabase: true,
      }),
      /requires SHADOW_DATABASE_URL/
    );
    assert.equal('SHADOW_DATABASE_URL' in env, false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('development environment validates shadow URL whenever the file provides it', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'nnkb-dev-env-'));
  const envFile = join(directory, '.env.development');

  try {
    await writeFile(
      envFile,
      [
        `DATABASE_URL="${validUrl}"`,
        'SHADOW_DATABASE_URL="postgresql://nnkb_user:placeholder@localhost:5433/nnkb_football_shop_dev_shadow?schema=public"',
      ].join('\n'),
      'utf8'
    );

    assert.throws(
      () => loadDevelopmentEnvironment({ env: {}, envFile }),
      /SHADOW_DATABASE_URL username must be nnkb_dev_user/
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('development example is valid and provisions only the dev database', () => {
  const backendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const examplePath = resolve(backendDirectory, '.env.development.example');
  const env = {};

  const identity = loadDevelopmentEnvironment({ env, envFile: examplePath });
  assert.equal(identity, DEVELOPMENT_DATABASE_IDENTITY);
  assert.equal(
    getDatabaseIdentity(env.SHADOW_DATABASE_URL),
    DEVELOPMENT_SHADOW_DATABASE_IDENTITY
  );
  assert.equal(
    assertDevelopmentShadowDatabaseUrl(env.SHADOW_DATABASE_URL),
    DEVELOPMENT_SHADOW_DATABASE_IDENTITY
  );
  assertDevelopmentProvisionAllowlist(
    env.ADMIN_PROVISION_ALLOWED_DATABASES,
    identity
  );
  assert.equal(DEVELOPMENT_ENV_PATH.endsWith('.env.development'), true);
});

test('missing development environment file fails closed', () => {
  assert.throws(
    () => loadDevelopmentEnvironment({ env: {}, envFile: 'missing-development-env' }),
    /Development environment file is missing/
  );
});
