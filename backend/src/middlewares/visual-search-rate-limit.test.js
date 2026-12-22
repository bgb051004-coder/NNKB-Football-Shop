import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { EventEmitter } from 'node:events';
import { once } from 'node:events';
import express from 'express';
import test from 'node:test';

import {
  visualSearchCustomerRateLimit,
} from './visual-search-rate-limit.middleware.js';
import {
  visualSearchConcurrency,
} from './visual-search-concurrency.middleware.js';

test('visual search applies an independent five-request window per Customer account', async (t) => {
  const app = express();

  app.use((req, res, next) => {
    const role = req.get('x-test-role');
    const accountId = req.get('x-test-account');

    if (role && accountId) {
      req.account = { id: accountId, role };
    }

    next();
  });

  app.get('/visual-search', visualSearchCustomerRateLimit, (req, res) => {
    res.status(200).json({ success: true });
  });

  const server = app.listen(0);
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const firstCustomerId = randomUUID();
  const secondCustomerId = randomUUID();

  async function send(role, accountId) {
    return fetch(`${baseUrl}/visual-search`, {
      headers: {
        'x-test-role': role,
        'x-test-account': accountId,
      },
    });
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const response = await send('CUSTOMER', firstCustomerId);
    assert.equal(response.status, 200);
  }

  const limitedCustomerResponse = await send('CUSTOMER', firstCustomerId);
  assert.equal(limitedCustomerResponse.status, 429);

  const otherCustomerResponse = await send('CUSTOMER', secondCustomerId);
  assert.equal(otherCustomerResponse.status, 200);

  const guestResponse = await send('', '');
  assert.equal(guestResponse.status, 200);

  const adminResponse = await send('ADMIN', randomUUID());
  assert.equal(adminResponse.status, 200);
});

test('visual search concurrency never admits more than two active requests and releases slots once', () => {
  function createResponse() {
    const response = new EventEmitter();
    response.statusCode = 200;
    response.status = (statusCode) => {
      response.statusCode = statusCode;
      return response;
    };
    response.json = (body) => {
      response.body = body;
      return response;
    };
    return response;
  }

  const firstResponse = createResponse();
  const secondResponse = createResponse();
  const rejectedResponse = createResponse();
  let firstNext = 0;
  let secondNext = 0;
  let rejectedNext = 0;

  visualSearchConcurrency({}, firstResponse, () => { firstNext++; });
  visualSearchConcurrency({}, secondResponse, () => { secondNext++; });
  visualSearchConcurrency({}, rejectedResponse, () => { rejectedNext++; });

  assert.equal(firstNext, 1);
  assert.equal(secondNext, 1);
  assert.equal(rejectedNext, 0);
  assert.equal(rejectedResponse.statusCode, 429);

  firstResponse.emit('finish');
  firstResponse.emit('close');

  const replacementResponse = createResponse();
  let replacementNext = 0;
  visualSearchConcurrency({}, replacementResponse, () => { replacementNext++; });
  assert.equal(replacementNext, 1);

  secondResponse.emit('close');
  replacementResponse.emit('finish');

  const afterReleaseResponse = createResponse();
  let afterReleaseNext = 0;
  visualSearchConcurrency({}, afterReleaseResponse, () => { afterReleaseNext++; });
  assert.equal(afterReleaseNext, 1);
  afterReleaseResponse.emit('finish');
});
