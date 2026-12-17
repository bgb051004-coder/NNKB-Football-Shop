import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assertDatabaseConfirmation,
  assertPasswordsMatch,
  assertProvisioningAllowed,
  CONFIRMATION_FLAG,
  provisionAdmin,
  resolveDatabaseTarget,
  runProvisioning,
  validateAdminInput,
} from '../scripts/provision-admin.js';

const validInput = {
  fullName: 'Local Admin',
  email: 'admin@example.test',
  password: 'LocalPassword123',
};
const databaseUrl =
  'postgresql://nnkb_dev_user:placeholder@localhost:5433/nnkb_football_shop_dev?schema=public';
const databaseIdentity = 'localhost:5433/nnkb_football_shop_dev';
const allowedDatabases = JSON.stringify([databaseIdentity]);

function makePrisma({ existingAccount = null, adminCount = 0, createError } = {}) {
  let transactionActive = false;
  const calls = {
    create: [],
    events: [],
    findFirst: [],
    hash: [],
    lock: [],
  };
  const transaction = {
    $executeRaw: async (strings, ...values) => {
      calls.lock.push({
        strings: Array.from(strings),
        values,
        inTransaction: transactionActive,
      });
      calls.events.push('lock');
      return 1;
    },
    account: {
      findFirst: async (args) => {
        calls.events.push('find-email');
        calls.findFirst.push(args);
        return existingAccount;
      },
      count: async () => {
        calls.events.push('count-admins');
        return adminCount;
      },
      create: async (args) => {
        calls.events.push('create');
        calls.create.push(args);
        if (createError) {
          throw createError;
        }
        const account = {
          id: 'admin-id',
          ...args.data,
        };
        return Object.fromEntries(
          Object.keys(args.select).map((field) => [field, account[field]])
        );
      },
    },
  };

  return {
    calls,
    prisma: {
      $transaction: async (callback) => {
        transactionActive = true;
        try {
          return await callback(transaction);
        } finally {
          transactionActive = false;
        }
      },
      $disconnect: async () => {},
    },
  };
}

test('provisioning is blocked outside development and test', () => {
  assert.throws(
    () => assertProvisioningAllowed('production', [CONFIRMATION_FLAG]),
    { code: 'UNSAFE_ENVIRONMENT' }
  );
  assert.throws(
    () => assertProvisioningAllowed(undefined, [CONFIRMATION_FLAG]),
    { code: 'UNSAFE_ENVIRONMENT' }
  );
});

test('provisioning requires exactly the confirmation flag and rejects other arguments', () => {
  assert.throws(
    () => assertProvisioningAllowed('development', []),
    { code: 'CONFIRMATION_REQUIRED' }
  );
  assert.throws(
    () => assertProvisioningAllowed('test', [CONFIRMATION_FLAG, 'password']),
    { code: 'CONFIRMATION_REQUIRED' }
  );
  assert.doesNotThrow(
    () => assertProvisioningAllowed('development', [CONFIRMATION_FLAG])
  );
  assert.doesNotThrow(
    () => assertProvisioningAllowed('test', [CONFIRMATION_FLAG])
  );
});

test('invalid PostgreSQL URLs are rejected without exposing their contents', () => {
  assert.throws(
    () => resolveDatabaseTarget('not a database URL with secret-value', allowedDatabases),
    (error) => {
      assert.equal(error.code, 'INVALID_DATABASE_URL');
      assert.equal(error.message.includes('secret-value'), false);
      return true;
    }
  );
  assert.throws(
    () => resolveDatabaseTarget('https://user:pass@example.test/db', allowedDatabases),
    { code: 'INVALID_DATABASE_URL' }
  );
  assert.throws(
    () => resolveDatabaseTarget('postgresql://user:pass@example.test/', allowedDatabases),
    { code: 'INVALID_DATABASE_URL' }
  );
});

test('database targets must exactly match the explicit allowlist', () => {
  assert.throws(
    () => resolveDatabaseTarget(databaseUrl, undefined),
    { code: 'DATABASE_ALLOWLIST_REQUIRED' }
  );
  assert.throws(
    () => resolveDatabaseTarget(
      'postgresql://user:pass@remote.example:5433/nnkb_local',
      allowedDatabases
    ),
    { code: 'DATABASE_NOT_ALLOWLISTED' }
  );
  assert.throws(
    () => resolveDatabaseTarget(
      'postgresql://user:pass@localhost:5433/nnkb_production',
      allowedDatabases
    ),
    { code: 'DATABASE_NOT_ALLOWLISTED' }
  );
});

test('database identity exposes only host, port, and database name', () => {
  const target = resolveDatabaseTarget(databaseUrl, allowedDatabases);

  assert.deepEqual(target, {
    host: 'localhost',
    port: '5433',
    databaseName: 'nnkb_football_shop_dev',
    identity: databaseIdentity,
  });
  assert.equal(JSON.stringify(target).includes('db-user'), false);
  assert.equal(JSON.stringify(target).includes('secret'), false);
  assert.equal(JSON.stringify(target).includes('schema'), false);
  assert.equal(JSON.stringify(target).includes('sslmode'), false);
});

test('database confirmation must exactly match and cannot be omitted', () => {
  assert.throws(
    () => assertDatabaseConfirmation(databaseIdentity, ''),
    { code: 'DATABASE_CONFIRMATION_MISMATCH' }
  );
  assert.throws(
    () => assertDatabaseConfirmation(databaseIdentity, undefined),
    { code: 'DATABASE_CONFIRMATION_MISMATCH' }
  );
  assert.throws(
    () => assertDatabaseConfirmation(databaseIdentity, 'localhost:5433/other'),
    { code: 'DATABASE_CONFIRMATION_MISMATCH' }
  );
  assert.doesNotThrow(
    () => assertDatabaseConfirmation(databaseIdentity, databaseIdentity)
  );
});

test('password confirmation rejects empty and mismatched values', () => {
  assert.throws(
    () => assertPasswordsMatch('', ''),
    { code: 'PASSWORD_REQUIRED' }
  );
  assert.throws(
    () => assertPasswordsMatch('FirstPassword123', 'SecondPassword123'),
    { code: 'PASSWORD_MISMATCH' }
  );
});

test('database confirmation failure stops before Prisma loading and password hashing', async () => {
  let prismaLoads = 0;
  let passwordHashes = 0;
  const visibleAnswers = ['localhost:5433/wrong-database'];

  await assert.rejects(
    runProvisioning({
      nodeEnv: 'development',
      args: [CONFIRMATION_FLAG],
      databaseUrl,
      allowedDatabases,
      promptVisible: async () => visibleAnswers.shift(),
      promptHidden: async () => {
        throw new Error('Password prompt must not be reached.');
      },
      loadPrisma: async () => {
        prismaLoads += 1;
        throw new Error('Prisma must not be loaded.');
      },
      passwordHasher: {
        hash: async () => {
          passwordHashes += 1;
        },
      },
    }),
    { code: 'DATABASE_CONFIRMATION_MISMATCH' }
  );

  assert.equal(prismaLoads, 0);
  assert.equal(passwordHashes, 0);
});

test('a non-development database username is rejected before Prisma loading', async () => {
  let prismaLoads = 0;
  let passwordHashes = 0;

  await assert.rejects(
    runProvisioning({
      nodeEnv: 'development',
      args: [CONFIRMATION_FLAG],
      databaseUrl:
        'postgresql://nnkb_user:placeholder@localhost:5433/nnkb_football_shop_dev?schema=public',
      allowedDatabases,
      promptVisible: async () => {
        throw new Error('Database confirmation prompt must not be reached.');
      },
      promptHidden: async () => '',
      loadPrisma: async () => {
        prismaLoads += 1;
        throw new Error('Prisma must not be loaded.');
      },
      passwordHasher: {
        hash: async () => {
          passwordHashes += 1;
        },
      },
    }),
    /username must be nnkb_dev_user/
  );

  assert.equal(prismaLoads, 0);
  assert.equal(passwordHashes, 0);
});

test('password mismatch stops before Prisma loading and password hashing', async () => {
  let prismaLoads = 0;
  let passwordHashes = 0;
  const visibleAnswers = [
    databaseIdentity,
    'Local Admin',
    'admin@example.test',
  ];
  const hiddenAnswers = ['FirstPassword123', 'SecondPassword123'];

  await assert.rejects(
    runProvisioning({
      nodeEnv: 'test',
      args: [CONFIRMATION_FLAG],
      databaseUrl,
      allowedDatabases,
      promptVisible: async () => visibleAnswers.shift(),
      promptHidden: async () => hiddenAnswers.shift(),
      loadPrisma: async () => {
        prismaLoads += 1;
        throw new Error('Prisma must not be loaded.');
      },
      passwordHasher: {
        hash: async () => {
          passwordHashes += 1;
        },
      },
    }),
    { code: 'PASSWORD_MISMATCH' }
  );

  assert.equal(prismaLoads, 0);
  assert.equal(passwordHashes, 0);
});

test('empty password stops before Prisma loading and password hashing', async () => {
  let prismaLoads = 0;
  let passwordHashes = 0;
  const visibleAnswers = [
    databaseIdentity,
    'Local Admin',
    'admin@example.test',
  ];
  const hiddenAnswers = ['', ''];

  await assert.rejects(
    runProvisioning({
      nodeEnv: 'test',
      args: [CONFIRMATION_FLAG],
      databaseUrl,
      allowedDatabases,
      promptVisible: async () => visibleAnswers.shift(),
      promptHidden: async () => hiddenAnswers.shift(),
      loadPrisma: async () => {
        prismaLoads += 1;
        throw new Error('Prisma must not be loaded.');
      },
      passwordHasher: {
        hash: async () => {
          passwordHashes += 1;
        },
      },
    }),
    { code: 'PASSWORD_REQUIRED' }
  );

  assert.equal(prismaLoads, 0);
  assert.equal(passwordHashes, 0);
});

test('passwords containing special characters remain unchanged by validation', () => {
  const specialPassword = 'P@ssw0rd!#$%^&*()';

  assert.equal(
    validateAdminInput({ ...validInput, password: specialPassword }).password,
    specialPassword
  );
});

test('matching hidden password entries preserve special characters for hashing', async () => {
  const { prisma, calls } = makePrisma();
  const visibleAnswers = [
    databaseIdentity,
    'Local Admin',
    'admin@example.test',
  ];
  const specialPassword = 'P@ssw0rd!#$%^&*()';
  const hiddenAnswers = [specialPassword, specialPassword];

  const result = await runProvisioning({
    nodeEnv: 'test',
    args: [CONFIRMATION_FLAG],
    databaseUrl,
    allowedDatabases,
    promptVisible: async () => visibleAnswers.shift(),
    promptHidden: async () => hiddenAnswers.shift(),
    loadPrisma: async () => prisma,
    passwordHasher: {
      hash: async (...args) => {
        calls.hash.push(args);
        return 'bcrypt-hash';
      },
    },
  });

  assert.equal(hiddenAnswers.length, 0);
  assert.deepEqual(calls.hash, [[specialPassword, 12]]);
  assert.equal(result.account.role, 'ADMIN');
});

test('input is normalized and validated using the existing registration policy', () => {
  assert.deepEqual(
    validateAdminInput({
      fullName: '  Local Admin  ',
      email: '  ADMIN@Example.Test ',
      password: validInput.password,
    }),
    {
      fullName: 'Local Admin',
      email: 'admin@example.test',
      password: validInput.password,
    }
  );
  assert.throws(
    () => validateAdminInput({ ...validInput, password: 'short' }),
    { code: 'INVALID_INPUT' }
  );
});

test('an existing email is rejected without creating or hashing an account', async () => {
  const { prisma, calls } = makePrisma({
    existingAccount: { id: 'existing-id' },
  });
  const passwordHasher = {
    hash: async (...args) => {
      calls.hash.push(args);
      return 'unused';
    },
  };

  await assert.rejects(
    provisionAdmin({ prisma, passwordHasher, input: { ...validInput } }),
    { code: 'ACCOUNT_EMAIL_EXISTS' }
  );
  assert.equal(calls.create.length, 0);
  assert.equal(calls.hash.length, 0);
  assert.equal(calls.findFirst[0].where.email.mode, 'insensitive');
});

test('an existing Admin prevents provisioning', async () => {
  const { prisma, calls } = makePrisma({ adminCount: 1 });
  const passwordHasher = {
    hash: async (...args) => {
      calls.hash.push(args);
      return 'unused';
    },
  };

  await assert.rejects(
    provisionAdmin({ prisma, passwordHasher, input: { ...validInput } }),
    { code: 'ADMIN_ALREADY_EXISTS' }
  );
  assert.equal(calls.create.length, 0);
  assert.equal(calls.hash.length, 0);
});

test('a new Admin is created active with bcrypt cost 12 and no password returned', async () => {
  const { prisma, calls } = makePrisma();
  const input = { ...validInput };
  const passwordHasher = {
    hash: async (...args) => {
      calls.hash.push(args);
      return 'bcrypt-hash';
    },
  };

  const account = await provisionAdmin({ prisma, passwordHasher, input });

  assert.deepEqual(calls.lock[0].strings, [
    'SELECT pg_advisory_xact_lock(724198, 2)',
  ]);
  assert.deepEqual(calls.lock[0].values, []);
  assert.equal(calls.lock[0].inTransaction, true);
  assert.deepEqual(calls.events, ['lock', 'find-email', 'count-admins', 'create']);
  assert.deepEqual(calls.hash, [[validInput.password, 12]]);
  assert.equal(calls.create.length, 1);
  assert.deepEqual(calls.create[0].data, {
    fullName: 'Local Admin',
    email: 'admin@example.test',
    passwordHash: 'bcrypt-hash',
    role: 'ADMIN',
    status: 'ACTIVE',
  });
  assert.equal('password' in account, false);
  assert.equal('passwordHash' in account, false);
  assert.equal(input.password, '');
});

test('a database unique conflict is reported as an existing email', async () => {
  const { prisma } = makePrisma({ createError: { code: 'P2002' } });

  await assert.rejects(
    provisionAdmin({
      prisma,
      passwordHasher: { hash: async () => 'bcrypt-hash' },
      input: { ...validInput },
    }),
    { code: 'ACCOUNT_EMAIL_EXISTS' }
  );
});
