import express from 'express';
import { getPublicAnnouncementController } from './announcement.controller.js';

const router = express.Router();

router.get('/', getPublicAnnouncementController);

export default router;
