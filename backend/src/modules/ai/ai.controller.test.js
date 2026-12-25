import assert from 'node:assert/strict';
import axios from 'axios';
import test from 'node:test';

import {
  getAIHealth,
  isLikelyFootballJersey,
  MIN_JERSEY_MARGIN,
  requiredSimilarity,
} from './ai.controller.js';

test('jersey gate accepts the observed jersey fixture margin and rejects unrelated images', () => {
  assert.equal(MIN_JERSEY_MARGIN, 0.05);
  assert.equal(isLikelyFootballJersey(0.073284), true);
  assert.equal(isLikelyFootballJersey(0.099440), true);
  assert.equal(isLikelyFootballJersey(-0.015312), false);
  assert.equal(isLikelyFootballJersey(Number.NaN), false);
  assert.equal(isLikelyFootballJersey(undefined), false);
});

test('a plain or distant shirt is searched but needs a close match', () => {
  assert.equal(requiredSimilarity(0.09), 0);
  assert.equal(requiredSimilarity(0.007), 0.7);
  assert.equal(requiredSimilarity(-0.034), null);
  assert.equal(requiredSimilarity(Number.NaN), null);
});

test('AI health response does not expose dependency error details', async (t) => {
  const internalDetail = 'connect ECONNREFUSED https://internal-user:secret@ai.internal:8000';
  t.mock.method(axios, 'get', async () => { throw new Error(internalDetail); });

  const response = {
    statusCode: null,
    body: null,
    status(statusCode) { this.statusCode = statusCode; return this; },
    json(body) { this.body = body; return this; },
  };

  await getAIHealth({}, response);

  assert.equal(response.statusCode, 503);
  assert.deepEqual(response.body, {
    success: false,
    message: 'AI Service is unavailable.',
  });
  assert.equal(JSON.stringify(response.body).includes(internalDetail), false);
  assert.equal(JSON.stringify(response.body).includes('secret'), false);
});
