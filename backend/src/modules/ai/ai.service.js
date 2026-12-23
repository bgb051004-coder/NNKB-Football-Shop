
import axios from 'axios';
import { AppError } from '../../utils/app-error.js';

import {
  getVisualSearchSimilarityThreshold,
} from '../system-config/system-config.service.js';

const AI_SERVICE_URL =
  process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';

export async function checkAIService() {
  try {
    const response = await axios.get(
      `${AI_SERVICE_URL}/api/health`,
      { timeout: 5000 }
    );

    return response.data;
  } catch {
    throw new AppError(
      503,
      'AI_SERVICE_UNAVAILABLE',
      'AI Service is unavailable.'
    );
  }
}

/**
 * Get the configured similarity threshold for AI Visual Search.
 * Accepts a Prisma transaction client to keep the read within a bounded transaction.
 */
export async function getVisualSearchThreshold(client) {
  return getVisualSearchSimilarityThreshold(client);
}
