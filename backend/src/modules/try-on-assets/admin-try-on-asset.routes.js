import express from 'express';
import { validateQuery } from '../../middlewares/validate.middleware.js';
import { listTryOnAssetsController } from './try-on-asset.controller.js';
import { tryOnAssetListQuerySchema } from './try-on-asset.validation.js';

const router = express.Router();

router.get('/', validateQuery(tryOnAssetListQuerySchema), listTryOnAssetsController);

export default router;
