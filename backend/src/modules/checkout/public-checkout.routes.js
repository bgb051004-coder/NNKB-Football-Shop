import express from 'express';
import { getPublicCheckoutConfigController } from './public-checkout.controller.js';

const router = express.Router();

router.get('/config', getPublicCheckoutConfigController);

export default router;
