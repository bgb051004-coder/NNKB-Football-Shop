import 'dotenv/config';

const configuredFrontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

export const frontendOrigin = new URL(configuredFrontendUrl).origin;

export const corsOptions = {
  origin(origin, callback) {
    if (!origin || origin === frontendOrigin) {
      return callback(null, origin || false);
    }

    return callback(null, false);
  },
  credentials: true,
};
