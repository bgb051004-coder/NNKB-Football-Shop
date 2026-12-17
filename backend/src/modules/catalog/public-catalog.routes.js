import express from 'express';
import { listPublicCatalogController } from './public-catalog.controller.js';

const router = express.Router();

router.get('/categories', listPublicCatalogController('category', 'Category'));
router.get('/teams', listPublicCatalogController('team', 'Team'));
router.get('/seasons', listPublicCatalogController('season', 'Season'));

export default router;
