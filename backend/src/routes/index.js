
import express from 'express';

import aiRoutes from '../modules/ai/ai.routes.js';
import { getAIHealth } from '../modules/ai/ai.controller.js';

const router = express.Router();

router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'NNKB Backend is running!',
    service: 'backend',
  });
});

// Keep the existing AI health endpoint.
router.get('/ai/health', getAIHealth);

// Versioned AI API.
router.use('/v1/ai', aiRoutes);

export default router;
