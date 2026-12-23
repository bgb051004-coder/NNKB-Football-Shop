import assert from 'node:assert/strict';
import test from 'node:test';
import { errorHandler } from '../src/middlewares/error.middleware.js';

async function invokeErrorHandler(error, path) {
  let responseStatus;
  let responseBody;
  const response = {
    headersSent: false,
    status(status) {
      responseStatus = status;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    },
  };
  const originalConsoleError = console.error;
  console.error = () => {};

  try {
    await errorHandler(
      error,
      { path, originalUrl: path },
      response,
      (nextError) => {
        throw nextError;
      }
    );
  } finally {
    console.error = originalConsoleError;
  }

  return { status: responseStatus, body: responseBody };
}

test('public Catalog server errors use the standard API error envelope', async () => {
  assert.deepEqual(
    await invokeErrorHandler(new Error('database detail'), '/api/v1/categories'),
    {
      status: 500,
      body: {
        success: false,
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Internal server error.',
          details: [],
        },
      },
    }
  );
});

test('malformed public Catalog JSON uses the standard API error envelope', async () => {
  assert.deepEqual(
    await invokeErrorHandler(
      Object.assign(new Error('invalid JSON'), { type: 'entity.parse.failed' }),
      '/api/v1/teams'
    ),
    {
      status: 400,
      body: {
        success: false,
        error: {
          code: 'BAD_REQUEST',
          message: 'Request body must contain valid JSON.',
          details: [],
        },
      },
    }
  );
});
