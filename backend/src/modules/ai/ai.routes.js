import express from 'express';

import {
  visualSearch,
} from './ai.controller.js';

import {
  uploadSingleImage,
} from '../../middlewares/upload.middleware.js';

import {
  validateImage,
} from '../../middlewares/validate-image.middleware.js';

import {
  optionalAuthenticate,
} from '../../middlewares/optional-authenticate.middleware.js';

import {
  visualSearchRateLimit,
  visualSearchCustomerRateLimit,
} from '../../middlewares/visual-search-rate-limit.middleware.js';

import {
  visualSearchConcurrency,
} from '../../middlewares/visual-search-concurrency.middleware.js';

const router = express.Router();

router.post(
  '/visual-search',
  visualSearchRateLimit,
  optionalAuthenticate,
  visualSearchCustomerRateLimit,
  visualSearchConcurrency,
  uploadSingleImage,
  validateImage,
  visualSearch
);

export default router;
