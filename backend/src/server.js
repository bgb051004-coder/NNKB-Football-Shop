
import app from './app.js';
import prisma from './config/prisma.js';
import { closeSessionPool } from './config/session.js';
import {
  startAdminNotificationJobs,
  stopAdminNotificationJobs,
} from './modules/notifications/admin-notification-jobs.runtime.js';
import {
  initializeProductImageEmbeddingLifecycle,
  stopProductImageEmbeddingLifecycle,
} from './services/product-image-embedding.runtime.js';

const PORT = process.env.PORT || 5000;

await initializeProductImageEmbeddingLifecycle();
startAdminNotificationJobs();

const server = app.listen(PORT, () => {
  console.log(`NNKB Backend is running at http://localhost:${PORT}`);
});

let isShuttingDown = false;

async function shutdown(signal) {
  if (isShuttingDown) return;

  isShuttingDown = true;
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);

  server.close(async (error) => {
    if (error) {
      console.error('Error while closing HTTP server.', {
        errorName: error?.name ?? 'Error',
        errorCode: typeof error?.code === 'string' ? error.code : 'UNKNOWN',
      });
      process.exitCode = 1;
    }

    try {
      stopAdminNotificationJobs();
      console.log('Admin notification jobs stopped successfully.');
      await stopProductImageEmbeddingLifecycle();
      console.log('Product image embedding workers stopped successfully.');
    } catch (workerError) {
      console.error(
        'Error while stopping product image embedding workers:',
        workerError?.name ?? 'Error'
      );
      process.exitCode = 1;
    }

    try {
      await prisma.$disconnect();
      console.log('Prisma connection closed successfully.');
    } catch (disconnectError) {
      console.error('Error while disconnecting Prisma.', {
        errorName: disconnectError?.name ?? 'Error',
        errorCode: typeof disconnectError?.code === 'string' ? disconnectError.code : 'UNKNOWN',
      });
      process.exitCode = 1;
    }

    try {
      await closeSessionPool();
      console.log('Session PostgreSQL pool closed successfully.');
    } catch (poolError) {
      console.error('Error while closing Session pool.', {
        errorName: poolError?.name ?? 'Error',
        errorCode: typeof poolError?.code === 'string' ? poolError.code : 'UNKNOWN',
      });
      process.exitCode = 1;
    }
  });
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
