
import express from 'express';
import cors from 'cors';
import routes from './routes/index.js';
import { corsOptions } from './config/cors.js';
import { errorHandler } from './middlewares/error.middleware.js';
import { sessionMiddleware } from './config/session.js';
import {
  PRODUCT_IMAGE_DIRECTORY,
  TRY_ON_ASSET_DIRECTORY,
} from './services/image-storage.service.js';
import { recordCriticalSystemSuccess } from './modules/notifications/security-events.service.js';

const app = express();

app.use(cors(corsOptions));
app.use(express.json());
app.use(sessionMiddleware);
app.use((req, res, next) => {
  res.once('finish', () => {
    if (res.statusCode < 400) recordCriticalSystemSuccess(req);
  });
  next();
});
app.use(
  '/uploads/products',
  express.static(PRODUCT_IMAGE_DIRECTORY, {
    dotfiles: 'deny',
    index: false,
    fallthrough: false,
  })
);
app.use(
  '/uploads/try-on',
  express.static(TRY_ON_ASSET_DIRECTORY, {
    dotfiles: 'deny',
    index: false,
    fallthrough: false,
  })
);
app.use('/api', routes);
app.use(errorHandler);

export default app;
