
import axios from 'axios';

import {
  getVisualSearchSimilarityThreshold,
} from '../system-config/system-config.service.js';

const AI_SERVICE_URL =
  process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';

const AI_MODEL_NAME = 'openai/clip-vit-base-patch32';
const EMBEDDING_DIMENSIONS = 512;


export async function checkAIService() {
  try {
    const response = await axios.get(
      `${AI_SERVICE_URL}/api/health`,
      { timeout: 5000 }
    );

    return response.data;
  } catch (error) {
    throw new Error(
      `Cannot connect to AI Service: ${error.message}`
    );
  }
}

export async function generateImageEmbedding(
  imageBuffer,
  mimeType,
  fileName,
  signal
) {
  const serviceKey = process.env.AI_SERVICE_INTERNAL_KEY;

  if (!serviceKey) {
    throw new Error('AI Service authentication is not configured.');
  }

  if (!Buffer.isBuffer(imageBuffer) || imageBuffer.length === 0) {
    throw new Error('Invalid image data.');
  }

  try {
    const formData = new FormData();

    const imageBlob = new Blob(
      [imageBuffer],
      { type: mimeType }
    );

    formData.append('image', imageBlob, fileName);

    const response = await axios.post(
      `${AI_SERVICE_URL}/internal/v1/embeddings/image`,
      formData,
      {
        headers: {
          'X-Internal-Service-Key': serviceKey,
        },
        timeout: 28_000,
        signal,
      }
    );

    const { embedding, modelName, dimensions } = response.data;

    if (modelName !== AI_MODEL_NAME) {
      throw new Error('AI Service returned an unexpected model.');
    }

    if (
      dimensions !== EMBEDDING_DIMENSIONS ||
      !Array.isArray(embedding) ||
      embedding.length !== EMBEDDING_DIMENSIONS
    ) {
      throw new Error('AI Service returned invalid embedding dimensions.');
    }

    if (!embedding.every(Number.isFinite)) {
      throw new Error('AI Service returned invalid embedding values.');
    }

    return {
      embedding,
      modelName,
      dimensions,
    };
  } catch (error) {
    if(signal?.aborted) {
      throw error;
    }
    if (error.response) {
      throw new Error(
        `AI Service error (${error.response.status}): ${
          error.response.data?.detail || 'Unknown error'
        }`
      );
    }

    throw new Error(
      `Cannot generate image embedding: ${error.message}`
    );
  }
}

/**
 * Get the configured similarity threshold for AI Visual Search.
 */
export async function getVisualSearchThreshold() {
  return getVisualSearchSimilarityThreshold();
}
