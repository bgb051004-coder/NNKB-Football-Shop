import assert from 'node:assert/strict';
import test from 'node:test';
import { AppError } from '../utils/app-error.js';
import { generateImageEmbedding } from './ai-embedding.service.js';

const MODEL_NAME = 'openai/clip-vit-base-patch32';
const SERVICE_KEY = 'test-only-service-key';

function configureAIService(t) {
  const previousUrl = process.env.AI_SERVICE_URL;
  const previousKey = process.env.AI_SERVICE_INTERNAL_KEY;

  process.env.AI_SERVICE_URL = 'http://127.0.0.1:8000';
  process.env.AI_SERVICE_INTERNAL_KEY = SERVICE_KEY;

  t.after(() => {
    if (previousUrl === undefined) {
      delete process.env.AI_SERVICE_URL;
    } else {
      process.env.AI_SERVICE_URL = previousUrl;
    }

    if (previousKey === undefined) {
      delete process.env.AI_SERVICE_INTERNAL_KEY;
    } else {
      process.env.AI_SERVICE_INTERNAL_KEY = previousKey;
    }
  });
}

function validEmbeddingResponse() {
  return {
    embedding: Array(512).fill(0.25),
    modelName: MODEL_NAME,
    dimensions: 512,
    jerseyMargin: 0.12,
  };
}

test('sends image options and validates the shared client response', async (t) => {
  configureAIService(t);

  let requestUrl;
  let requestOptions;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requestUrl = url;
    requestOptions = options;
    return new Response(JSON.stringify(validEmbeddingResponse()), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  });

  const result = await generateImageEmbedding(Buffer.from('image bytes'), {
    filename: 'product.png',
    mimeType: 'image/png',
    signal: new AbortController().signal,
  });

  assert.equal(
    requestUrl,
    'http://127.0.0.1:8000/internal/v1/embeddings/image'
  );
  assert.equal(requestOptions.method, 'POST');
  assert.equal(requestOptions.headers['X-Internal-Service-Key'], SERVICE_KEY);
  assert.equal(requestOptions.signal.aborted, false);
  assert.equal(result.modelName, MODEL_NAME);
  assert.equal(result.dimensions, 512);
  assert.equal(result.jerseyMargin, 0.12);
  assert.equal(result.embedding.length, 512);
  assert.ok(result.embedding.every(Number.isFinite));
});

test('maps HTTP and invalid embedding responses to sanitized AppErrors', async (t) => {
  configureAIService(t);
  let response = new Response(SERVICE_KEY, { status: 401 });
  t.mock.method(
    globalThis,
    'fetch',
    async () => response
  );

  await assert.rejects(
    generateImageEmbedding(Buffer.from('image bytes')),
    (error) => error instanceof AppError
      && error.status === 503
      && error.code === 'AI_SERVICE_AUTH_ERROR'
      && !error.message.includes(SERVICE_KEY)
  );

  response = new Response(
    JSON.stringify({
      ...validEmbeddingResponse(),
      embedding: [Number.POSITIVE_INFINITY],
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }
  );

  await assert.rejects(
    generateImageEmbedding(Buffer.from('image bytes')),
    (error) => error instanceof AppError
      && error.status === 502
      && error.code === 'AI_INVALID_RESPONSE'
  );
});

test('aborts the AI request when the caller signal is aborted', async (t) => {
  configureAIService(t);

  let requestSignal;
  t.mock.method(globalThis, 'fetch', async (_url, options) => {
    requestSignal = options.signal;
    return new Promise((_resolve, reject) => {
      requestSignal.addEventListener(
        'abort',
        () => reject(new DOMException('Aborted.', 'AbortError')),
        { once: true }
      );
    });
  });

  const caller = new AbortController();
  const request = generateImageEmbedding(Buffer.from('image bytes'), {
    signal: caller.signal,
  });
  caller.abort();

  await assert.rejects(
    request,
    (error) => error instanceof AppError
      && error.status === 499
      && error.code === 'AI_REQUEST_ABORTED'
      && !error.message.includes(SERVICE_KEY)
  );
  assert.equal(requestSignal.aborted, true);
});
