
import axios from 'axios';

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
  } catch (error) {
    throw new Error(
      `Cannot connect to AI Service: ${error.message}`
    );
  }
}

/**
 * Get the configured similarity threshold for AI Visual Search.
 */
export async function getVisualSearchThreshold() {
  return getVisualSearchSimilarityThreshold();
}
