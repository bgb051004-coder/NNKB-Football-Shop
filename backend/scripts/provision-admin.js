import bcrypt from 'bcrypt';
import { createInterface } from 'node:readline/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { registerSchema } from '../src/modules/auth/auth.validation.js';
import {
  assertDevelopmentDatabaseUrl,
  assertDevelopmentProvisionAllowlist,
  loadDevelopmentEnvironment,
} from '../src/config/development-environment.js';

const BCRYPT_ROUNDS = 12;
function getSafeErrorCode(error) {
  return typeof error?.code === 'string' && /^[A-Z0-9_]{1,80}$/.test(error.code)
    ? error.code
    : 'UNKNOWN';
}

export const CONFIRMATION_FLAG = '--confirm-admin-provision';

export class ProvisioningError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ProvisioningError';
    this.code = code;
  }
}

export function assertProvisioningAllowed(nodeEnv, args) {
  if (!['development', 'test'].includes(nodeEnv)) {
    throw new ProvisioningError(
      'UNSAFE_ENVIRONMENT',
      'Admin provisioning is allowed only when NODE_ENV is development or test.'
    );
  }

  if (args.length !== 1 || args[0] !== CONFIRMATION_FLAG) {
    throw new ProvisioningError(
      'CONFIRMATION_REQUIRED',
      `Re-run with the explicit ${CONFIRMATION_FLAG} flag. No other command-line arguments are accepted.`
    );
  }
}

export function resolveDatabaseTarget(databaseUrl, allowlistJson) {
  let parsedUrl;

  try {
    parsedUrl = new URL(databaseUrl);
  } catch {
    throw new ProvisioningError(
      'INVALID_DATABASE_URL',
      'DATABASE_URL is invalid or does not identify a PostgreSQL database.'
    );
  }

  if (!['postgres:', 'postgresql:'].includes(parsedUrl.protocol.toLowerCase())) {
    throw new ProvisioningError(
      'INVALID_DATABASE_URL',
      'DATABASE_URL must use the PostgreSQL protocol.'
    );
  }

  const host = parsedUrl.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  const port = parsedUrl.port || '5432';
  const encodedPath = parsedUrl.pathname.slice(1);
  let databaseName;

  try {
    databaseName = decodeURIComponent(encodedPath);
  } catch {
    throw new ProvisioningError(
      'INVALID_DATABASE_URL',
      'DATABASE_URL does not contain a valid database name.'
    );
  }

  const numericPort = Number(port);
  if (
    !host
    || !databaseName
    || encodedPath.includes('/')
    || !Number.isInteger(numericPort)
    || numericPort < 1
    || numericPort > 65535
    || /[\u0000-\u001f\u007f]/.test(databaseName)
  ) {
    throw new ProvisioningError(
      'INVALID_DATABASE_URL',
      'DATABASE_URL must identify a host, valid port, and database name.'
    );
  }

  let allowlist;
  try {
    allowlist = JSON.parse(allowlistJson);
  } catch {
    throw new ProvisioningError(
      'DATABASE_ALLOWLIST_REQUIRED',
      'ADMIN_PROVISION_ALLOWED_DATABASES must be a JSON array of approved database identities.'
    );
  }

  if (
    !Array.isArray(allowlist)
    || allowlist.length === 0
    || allowlist.some((item) => (
      typeof item !== 'string'
      || item.length === 0
      || item !== item.trim()
      || /[\u0000-\u001f\u007f]/.test(item)
    ))
  ) {
    throw new ProvisioningError(
      'DATABASE_ALLOWLIST_REQUIRED',
      'ADMIN_PROVISION_ALLOWED_DATABASES must be a non-empty JSON array of database identities.'
    );
  }

  const displayHost = host.includes(':') ? `[${host}]` : host;
  const identity = `${displayHost}:${numericPort}/${encodeURIComponent(databaseName)}`;

  if (!allowlist.includes(identity)) {
    throw new ProvisioningError(
      'DATABASE_NOT_ALLOWLISTED',
      'The configured Database target is not in ADMIN_PROVISION_ALLOWED_DATABASES.'
    );
  }

  return {
    host: displayHost,
    port: String(numericPort),
    databaseName,
    identity,
  };
}

export function assertDatabaseConfirmation(identity, confirmation) {
  if (confirmation !== identity) {
    throw new ProvisioningError(
      'DATABASE_CONFIRMATION_MISMATCH',
      'Database confirmation did not match exactly. No account was created.'
    );
  }
}

export function assertPasswordsMatch(password, confirmation) {
  if (
    typeof password !== 'string'
    || password.length === 0
    || typeof confirmation !== 'string'
    || confirmation.length === 0
  ) {
    throw new ProvisioningError(
      'PASSWORD_REQUIRED',
      'Password fields must not be empty.'
    );
  }

  if (password !== confirmation) {
    throw new ProvisioningError(
      'PASSWORD_MISMATCH',
      'Passwords did not match. No account was created.'
    );
  }
}

export function validateAdminInput(input) {
  const result = registerSchema.safeParse({
    fullName: input.fullName,
    email: input.email,
    password: input.password,
  });

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'input'}: ${issue.message}`)
      .join('; ');
    throw new ProvisioningError('INVALID_INPUT', details);
  }

  return result.data;
}

export async function provisionAdmin({ prisma, passwordHasher, input }) {
  return prisma.$transaction(async (transaction) => {
    await transaction.$executeRaw`SELECT pg_advisory_xact_lock(724198, 2)`;

    const existingAccount = await transaction.account.findFirst({
      where: {
        email: {
          equals: input.email,
          mode: 'insensitive',
        },
      },
      select: { id: true },
    });

    if (existingAccount) {
      throw new ProvisioningError(
        'ACCOUNT_EMAIL_EXISTS',
        'An account with this email already exists. No account was changed.'
      );
    }

    const adminCount = await transaction.account.count({
      where: { role: 'ADMIN' },
    });

    if (adminCount > 0) {
      throw new ProvisioningError(
        'ADMIN_ALREADY_EXISTS',
        'An Admin account already exists. Provisioning another Admin is disabled.'
      );
    }

    const passwordHash = await passwordHasher.hash(input.password, BCRYPT_ROUNDS);
    input.password = '';

    try {
      return await transaction.account.create({
        data: {
          fullName: input.fullName,
          email: input.email,
          passwordHash,
          role: 'ADMIN',
          status: 'ACTIVE',
        },
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          status: true,
        },
      });
    } catch (error) {
      if (error?.code === 'P2002') {
        throw new ProvisioningError(
          'ACCOUNT_EMAIL_EXISTS',
          'An account with this email already exists. No account was changed.'
        );
      }

      throw error;
    }
  });
}

async function askForVisibleInput(question) {
  const prompt = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    return await prompt.question(question);
  } finally {
    prompt.close();
  }
}

function askForHiddenPassword(question) {
  const input = process.stdin;
  const output = process.stdout;

  if (!input.isTTY || typeof input.setRawMode !== 'function') {
    throw new ProvisioningError(
      'INTERACTIVE_TTY_REQUIRED',
      'A terminal is required so the password can be entered without echo.'
    );
  }

  const wasRaw = input.isRaw === true;
  input.setEncoding('utf8');
  input.setRawMode(true);
  input.resume();
  output.write(question);

  return new Promise((resolvePassword, rejectPassword) => {
    let password = '';
    let settled = false;

    const finish = (error) => {
      if (settled) {
        return;
      }
      settled = true;
      input.off('data', onData);
      input.off('error', onError);

      try {
        input.setRawMode(wasRaw);
      } catch (restoreError) {
        error = error || restoreError;
      }

      output.write('\n');
      if (error) {
        password = '';
        rejectPassword(error);
      } else {
        resolvePassword(password);
        password = '';
      }
    };

    const onData = (chunk) => {
      for (const character of chunk) {
        if (character === '\u0003' || character === '\u0004') {
          finish(new ProvisioningError('CANCELLED', 'Admin provisioning cancelled.'));
          return;
        }

        if (character === '\r' || character === '\n') {
          finish();
          return;
        }

        if (character === '\u007f' || character === '\b') {
          password = Array.from(password).slice(0, -1).join('');
          continue;
        }

        if (character.codePointAt(0) >= 0x20) {
          password += character;
        }
      }
    };

    const onError = (error) => finish(error);
    input.on('data', onData);
    input.once('error', onError);
  });
}

export async function runProvisioning({
  nodeEnv,
  args,
  databaseUrl,
  allowedDatabases,
  promptVisible,
  promptHidden,
  loadPrisma,
  passwordHasher,
}) {
  assertProvisioningAllowed(nodeEnv, args);

  const developmentIdentity = assertDevelopmentDatabaseUrl(databaseUrl);
  assertDevelopmentProvisionAllowlist(allowedDatabases, developmentIdentity);
  const target = resolveDatabaseTarget(databaseUrl, allowedDatabases);
  console.log(`Database target: ${target.identity}`);

  const databaseConfirmation = await promptVisible(
    'Type the exact Database target shown above to continue: '
  );
  assertDatabaseConfirmation(target.identity, databaseConfirmation);

  const fullName = await promptVisible('Admin full name: ');
  const email = await promptVisible('Admin email: ');
  let password = '';
  let passwordConfirmation = '';
  let input;
  let prisma;
  let result;
  let failure;
  let accountCreated = false;

  try {
    password = await promptHidden('Admin password (input hidden): ');
    passwordConfirmation = await promptHidden('Re-enter Admin password (input hidden): ');
    assertPasswordsMatch(password, passwordConfirmation);

    input = validateAdminInput({ fullName, email, password });
    password = '';
    passwordConfirmation = '';

    prisma = await loadPrisma();
    const account = await provisionAdmin({
      prisma,
      passwordHasher,
      input,
    });
    accountCreated = true;
    result = { account, databaseIdentity: target.identity };
  } catch (error) {
    failure = error;
  } finally {
    password = '';
    passwordConfirmation = '';
    if (input) {
      input.password = '';
    }

    if (prisma) {
      try {
        await prisma.$disconnect();
      } catch (error) {
        if (!failure) {
          failure = new ProvisioningError(
            'PRISMA_DISCONNECT_FAILED',
            accountCreated
              ? 'Account creation may have succeeded. Verify the email before retrying.'
              : 'Prisma could not close its connection.'
          );
        }
        failure.disconnectCode = getSafeErrorCode(error);
      }
    }
  }

  if (failure) {
    throw failure;
  }

  return result;
}

async function runCli() {
  try {
    loadDevelopmentEnvironment();
    const result = await runProvisioning({
      nodeEnv: process.env.NODE_ENV,
      args: process.argv.slice(2),
      databaseUrl: process.env.DATABASE_URL,
      allowedDatabases: process.env.ADMIN_PROVISION_ALLOWED_DATABASES,
      promptVisible: askForVisibleInput,
      promptHidden: askForHiddenPassword,
      loadPrisma: async () => {
        const prismaModule = await import('../src/config/prisma.js');
        return prismaModule.default;
      },
      passwordHasher: bcrypt,
    });

    const { account, databaseIdentity } = result;
    console.log(
      `Created ${account.role} account ${account.email} (${account.id}) with status ${account.status} on ${databaseIdentity}.`
    );
  } catch (error) {
    if (error instanceof ProvisioningError) {
      console.error(`${error.code}: ${error.message}`);
    } else {
      console.error('Admin provisioning failed.');
      if (error?.code) {
        console.error(`Error code: ${getSafeErrorCode(error)}`);
      }
    }
    if (error?.disconnectCode) {
      console.error(`Prisma disconnect error code: ${getSafeErrorCode({ code: error.disconnectCode })}`);
    }
    process.exitCode = 1;
  }
}

const isDirectExecution = process.argv[1]
  && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isDirectExecution) {
  await runCli();
}
