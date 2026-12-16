
import express from 'express';
import cors from 'cors';
import routes from './routes/index.js';
import { errorHandler } from './middlewares/error.middleware.js';
import { sessionMiddleware } from './config/session.js';

const app = express();

app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true,
}));

app.use(express.json());
app.use(sessionMiddleware);

app.use('/api', routes);

// Error Handler must be registered after all routes.
app.use(errorHandler);

export default app;
