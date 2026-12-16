
import 'dotenv/config';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import pg from 'pg';

const { Pool } = pg;

const PgSession = connectPgSimple(session);

if (!process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET is not configured.');
}

const sessionPool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

sessionPool.on('error', (error) => {
  console.error('Session PostgreSQL pool error:', error);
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

export async function closeSessionPool() {
  await sessionPool.end();
}
