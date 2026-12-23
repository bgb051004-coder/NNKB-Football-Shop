import assert from 'node:assert/strict';
import axios from 'axios';
import test from 'node:test';

import { getAIHealth } from './ai.controller.js';

test('AI health response does not expose dependency error details', async (t) => {
  const internalDetail = 'connect ECONNREFUSED https://internal-user:secret@ai.internal:8000';

  t.mock.method(axios, 'get', async () => {
    throw new Error(internalDetail);
  });

  const response = {
    statusCode: null,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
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
