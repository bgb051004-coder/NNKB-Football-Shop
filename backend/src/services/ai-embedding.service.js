
import { AppError } from '../utils/app-error.js';

const EXPECTED_MODEL_NAME = 'openai/clip-vit-base-patch32';
const EXPECTED_DIMENSIONS = 512;
const REQUEST_TIMEOUT_MS = 30_000;

function getAIServiceConfig() {
  const baseUrl = process.env.AI_SERVICE_URL?.trim();
  const serviceKey = process.env.AI_SERVICE_INTERNAL_KEY;

  if (!baseUrl || !serviceKey) {
    throw new AppError(
      503,
      'AI_SERVICE_NOT_CONFIGURED',
      'AI Service configuration is missing.'
    );
  }

  let parsedUrl;

  try {
    parsedUrl = new URL(baseUrl);
  } catch {
    throw new AppError(
      503,
      'AI_SERVICE_INVALID_URL',
      'AI Service URL is invalid.'
    );
  }

  if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    throw new AppError(
      503,
      'AI_SERVICE_INVALID_URL',
      'AI Service URL protocol is invalid.'
    );
  }

  return {
    baseUrl: parsedUrl.toString().replace(/\/+$/, ''),
    serviceKey,
  };
}

function validateEmbeddingResponse(data) {
  if (
    !data
    || !Array.isArray(data.embedding)
    || data.embedding.length !== EXPECTED_DIMENSIONS
    || !data.embedding.every(
      (value) => typeof value === 'number' && Number.isFinite(value)
    )
    || data.modelName !== EXPECTED_MODEL_NAME
    || data.dimensions !== EXPECTED_DIMENSIONS
  ) {
    throw new AppError(
      502,
      'AI_INVALID_RESPONSE',
      'AI Service returned an invalid embedding response.'
    );
  }

  return {
    embedding: data.embedding,
    modelName: data.modelName,
    dimensions: data.dimensions,
  };
}

function getAbortError(timedOut) {
  return timedOut
    ? new AppError(
        504,
        'AI_SERVICE_TIMEOUT',
        'AI Service request timed out.'
      )
    : new AppError(
        499,
        'AI_REQUEST_ABORTED',
        'AI Service request was cancelled.'
      );
}

export async function generateImageEmbedding(imageBuffer, {
  filename = 'image.jpg',
  mimeType = 'image/jpeg',
  signal,
} = {}) {
  if (!Buffer.isBuffer(imageBuffer) || imageBuffer.length === 0) {
    throw new AppError(
      400,
      'INVALID_IMAGE_BUFFER',
      'A valid image buffer is required.'
    );
  }

  const { baseUrl, serviceKey } = getAIServiceConfig();

  const formData = new FormData();

  const imageBlob = new Blob(
    [new Uint8Array(imageBuffer)],
    { type: mimeType }
  );

  formData.append('image', imageBlob, filename);

  const controller = new AbortController();
  let timedOut = false;

  const timeout = setTimeout(
    () => {
      timedOut = true;
      controller.abort();
    },
    REQUEST_TIMEOUT_MS
  );
  const abortFromCaller = () => controller.abort(signal.reason);

  if (signal) {
    if (signal.aborted) {
      abortFromCaller();
    } else {
      signal.addEventListener('abort', abortFromCaller, { once: true });
    }
  }

  try {
    let response;

    try {
      response = await fetch(
        `${baseUrl}/internal/v1/embeddings/image`,
        {
          method: 'POST',
          headers: {
            'X-Internal-Service-Key': serviceKey,
          },
          body: formData,
          signal: controller.signal,
        }
      );
    } catch {
      if (controller.signal.aborted) {
        throw getAbortError(timedOut);
      }

      throw new AppError(
        503,
        'AI_SERVICE_UNAVAILABLE',
        'Unable to connect to AI Service.'
      );
    }

    if (!response.ok) {
      const status = response.status;

      if (status === 401 || status === 503) {
        throw new AppError(
          503,
          'AI_SERVICE_AUTH_ERROR',
          'AI Service authentication or configuration failed.'
        );
      }

      if (status === 413 || status === 400) {
        throw new AppError(
          400,
          'AI_IMAGE_REJECTED',
          'AI Service rejected the image.'
        );
      }

      throw new AppError(
        502,
        'AI_SERVICE_ERROR',
        'AI Service returned an unsuccessful response.'
      );
    }

    let data;

    try {
      data = await response.json();
    } catch {
      if (controller.signal.aborted) {
        throw getAbortError(timedOut);
      }

      throw new AppError(
        502,
        'AI_INVALID_RESPONSE',
        'AI Service returned invalid JSON.'
      );
    }

    return validateEmbeddingResponse(data);
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', abortFromCaller);
  }
}
