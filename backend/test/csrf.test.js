import assert from 'node:assert/strict';
import test from 'node:test';
import { csrfProtection } from '../src/middlewares/csrf.middleware.js';

function runCsrfMiddleware(headers, sessionToken = 'session-bound-token') {
  let called = false;
  let error;

  const req = {
    session: { csrfToken: sessionToken },
    get(name) {
      return headers[name.toLowerCase()];
    },
  };

  csrfProtection(req, {}, (nextError) => {
    called = true;
    error = nextError;
  });

  return { called, error };
}

test('CSRF accepts a matching token from the configured frontend origin', () => {
  const result = runCsrfMiddleware({
    origin: 'http://localhost:5173',
    'x-csrf-token': 'session-bound-token',
  });

  assert.equal(result.called, true);
  assert.equal(result.error, undefined);
});

test('CSRF rejects missing tokens and tokens from another session', () => {
  const withoutToken = runCsrfMiddleware({ origin: 'http://localhost:5173' });
  const foreignToken = runCsrfMiddleware({
    origin: 'http://localhost:5173',
    'x-csrf-token': 'another-session-token',
  });

  assert.equal(withoutToken.error.code, 'CSRF_TOKEN_INVALID');
  assert.equal(foreignToken.error.code, 'CSRF_TOKEN_INVALID');
});

test('CSRF rejects untrusted or missing request origins', () => {
  const untrusted = runCsrfMiddleware({
    origin: 'https://attacker.example',
    'x-csrf-token': 'session-bound-token',
  });
  const missing = runCsrfMiddleware({
    'x-csrf-token': 'session-bound-token',
  });

  assert.equal(untrusted.error.code, 'ORIGIN_NOT_ALLOWED');
  assert.equal(missing.error.code, 'ORIGIN_NOT_ALLOWED');
});

test('CSRF accepts a trusted Referer when Origin is absent', () => {
  const result = runCsrfMiddleware({
    referer: 'http://localhost:5173/account',
    'x-csrf-token': 'session-bound-token',
  });

  assert.equal(result.called, true);
  assert.equal(result.error, undefined);
});
