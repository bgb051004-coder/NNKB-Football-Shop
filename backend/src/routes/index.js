import express from 'express';
import aiRoutes from '../modules/ai/ai.routes.js';

const router = express.Router();

router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'NNKB Backend is running!',
    service: 'backend',
  });
});
router.use('/ai', aiRoutes);

export default router;