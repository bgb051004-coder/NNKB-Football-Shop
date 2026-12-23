
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import pg from 'pg';
import { assertDevelopmentDatabaseConfiguration } from './development-environment.js';

const { Pool } = pg;

const PgSession = connectPgSimple(session);

if (process.env.NODE_ENV !== 'production') {
  assertDevelopmentDatabaseConfiguration(
    process.env.DATABASE_URL,
    process.env.SHADOW_DATABASE_URL
  );
}

if (!process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET is not configured.');
}

function getSafeErrorMetadata(error) {
  return {
    errorName: typeof error?.name === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(error.name)
      ? error.name
      : 'Error',
    errorCode: typeof error?.code === 'string' && /^[A-Z0-9_]{1,80}$/.test(error.code)
      ? error.code
      : 'UNKNOWN',
  };
}

const sessionPool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const adminLoginLockPool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 1,
});

sessionPool.on('error', (error) => {
  console.error('Session PostgreSQL pool error.', {
    ...getSafeErrorMetadata(error),
  });
});

adminLoginLockPool.on('error', (error) => {
  console.error('Admin login lock PostgreSQL pool error.', {
    errorName: error?.name ?? 'Error',
    errorCode: typeof error?.code === 'string' ? error.code : 'UNKNOWN',
  });
});

const sessionStore = new PgSession({
  pool: sessionPool,
  tableName: 'user_sessions',
  createTableIfMissing: true,
  pruneSessionInterval: 15 * 60,
});

export const sessionMiddleware = session({
  store: sessionStore,
  secret: process.env.SESSION_SECRET,
  name: 'nnkb.sid',
  resave: false,
  saveUninitialized: false,
  rolling: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 24 * 60 * 60 * 1000,
  },
});

export async function querySessionStore(text, values) {
  return sessionPool.query(text, values);
}

export async function withAdminLoginLock(callback) {
  const client = await adminLoginLockPool.connect();
  let lockAcquired = false;
  let operationError;
  let releaseError;

  try {
    await client.query('SELECT pg_advisory_lock($1, $2)', [724198, 1]);
    lockAcquired = true;
    return await callback();
  } catch (error) {
    operationError = error;
    throw error;
  } finally {
    let unlockError;

    if (lockAcquired) {
      try {
        const result = await client.query(
          'SELECT pg_advisory_unlock($1, $2) AS unlocked',
          [724198, 1]
        );

        if (!result.rows[0]?.unlocked) {
          throw new Error('Admin login advisory lock was not held.');
        }
      } catch (error) {
        releaseError = error;

        if (operationError) {
          console.error('Failed to release Admin login advisory lock.', {
            errorName: error?.name ?? 'Error',
            errorCode: typeof error?.code === 'string' ? error.code : 'UNKNOWN',
          });
        } else {
          unlockError = error;
        }
      }
    }

    client.release(releaseError);

    if (unlockError) {
      throw unlockError;
    }
  }
}

export async function closeSessionPool() {
  await Promise.all([
    sessionPool.end(),
    adminLoginLockPool.end(),
  ]);
}
