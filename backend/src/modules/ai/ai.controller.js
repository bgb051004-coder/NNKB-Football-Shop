
import { checkAIService } from './ai.service.js';

export async function getAIHealth(req, res) {
  try {
    const data = await checkAIService();

    res.status(200).json({
      success: true,
      message: 'Backend connected to AI Service successfully!',
      aiService: data,
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      message: error.message,
    });
  }
}
