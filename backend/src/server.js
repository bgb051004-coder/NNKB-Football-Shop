
import app from './app.js';
import prisma from './config/prisma.js';
import { closeSessionPool } from './config/session.js';
import {
  startAdminNotificationJobs,
  stopAdminNotificationJobs,
} from './modules/notifications/admin-notification-jobs.runtime.js';
import { notificationStreams } from './modules/notifications/notification-stream.js';
import { startOrderConfirmationEmails } from './modules/orders/order-confirmation-email.js';
import { bankTransferExpiryJob } from './modules/orders/bank-transfer-expiry.job.js';
import {
  initializeProductImageEmbeddingLifecycle,
  stopProductImageEmbeddingLifecycle,
} from './services/product-image-embedding.runtime.js';

const PORT = process.env.PORT || 5000;

await initializeProductImageEmbeddingLifecycle();
startAdminNotificationJobs();
bankTransferExpiryJob.start();
startOrderConfirmationEmails();

const server = app.listen(PORT, () => {
  console.log(`NNKB Backend is running at http://localhost:${PORT}`);
});

let isShuttingDown = false;

function getSafeErrorMetadata(error) {
  return {
    errorName: typeof error?.name === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(error.name)
      ? error.name
      : 'Error',
    errorCode: typeof error?.code === 'string' && /^[A-Z0-9_]{1,80}$/.test(error.code)
      ? error.code
      : 'UNKNOWN',
  };
}


async function shutdown(signal) {
  if (isShuttingDown) return;

  isShuttingDown = true;
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);

  // Open streams never finish by themselves and would keep the server alive.
  notificationStreams.closeAll();

  server.close(async (error) => {
    if (error) {
      console.error('Error while closing HTTP server.', {
        ...getSafeErrorMetadata(error),
      });
      process.exitCode = 1;
    }

    try {
      stopAdminNotificationJobs();
      bankTransferExpiryJob.stop();
      console.log('Admin notification jobs stopped successfully.');
      await stopProductImageEmbeddingLifecycle();
      console.log('Product image embedding workers stopped successfully.');
    } catch (workerError) {
      console.error(
        'Error while stopping product image embedding workers:',
        getSafeErrorMetadata(workerError).errorName
      );
      process.exitCode = 1;
    }

    try {
      await prisma.$disconnect();
      console.log('Prisma connection closed successfully.');
    } catch (disconnectError) {
      console.error('Error while disconnecting Prisma.', {
        ...getSafeErrorMetadata(disconnectError),
      });
      process.exitCode = 1;
    }

    try {
      await closeSessionPool();
      console.log('Session PostgreSQL pool closed successfully.');
    } catch (poolError) {
      console.error('Error while closing Session pool.', {
        ...getSafeErrorMetadata(poolError),
      });
      process.exitCode = 1;
    }
  });
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
