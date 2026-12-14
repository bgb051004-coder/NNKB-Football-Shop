
import axios from 'axios';

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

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
