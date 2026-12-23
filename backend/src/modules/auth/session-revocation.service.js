import { querySessionStore } from '../../config/session.js';

export async function revokeAccountSessions(accountId) {
  await querySessionStore(
    `DELETE FROM "user_sessions"
     WHERE "sess"->>'accountId' = $1`,
    [accountId]
  );
}

export async function revokeOtherAccountSessions(accountId, currentSessionId) {
  await querySessionStore(
    `DELETE FROM "user_sessions"
     WHERE "sess"->>'accountId' = $1
       AND "sid" <> $2`,
    [accountId, currentSessionId]
  );
}

export async function revokeAdminSessions() {
  await querySessionStore(
    `DELETE FROM "user_sessions" AS stored_session
     USING "accounts" AS account
     WHERE stored_session."sess"->>'accountId' = account."id"::text
       AND account."role" = 'ADMIN'::account_role`
  );
}

export async function revokeOtherAdminSessions(accountId, currentSessionId) {
  await querySessionStore(
    `DELETE FROM "user_sessions"
     WHERE "sess"->>'accountId' = $1
       AND "sid" <> $2`,
    [accountId, currentSessionId]
  );
}
