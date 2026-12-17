
const isProduction = process.env.NODE_ENV === 'production';

const configuredFrontendUrl = process.env.FRONTEND_URL
  || (isProduction ? null : 'http://localhost:5173');

if (!configuredFrontendUrl) {
  throw new Error('FRONTEND_URL is required in production.');
}

let frontendUrl;

try {
  frontendUrl = new URL(configuredFrontendUrl);
} catch {
  throw new Error('FRONTEND_URL must be a valid URL.');
}

if (!['http:', 'https:'].includes(frontendUrl.protocol)) {
  throw new Error('FRONTEND_URL must use HTTP or HTTPS.');
}

export const frontendOrigin = frontendUrl.origin;

export const corsOptions = {
  origin(origin, callback) {
    if (!origin || origin === frontendOrigin) {
      return callback(null, origin || false);
    }

    return callback(null, false);
  },
  credentials: true,
};
