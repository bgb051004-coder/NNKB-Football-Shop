
import express from 'express';
import { getAIHealth } from './ai.controller.js';

const router = express.Router();

router.get('/health', getAIHealth);

export default router;
