import { AppError } from '../utils/app-error.js';

function getSafeErrorName(error) {
  return typeof error?.name === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(error.name)
    ? error.name
    : 'Error';
}

function getSafeFailureCode(error) {
  return typeof error?.code === 'string'
    && /^[A-Z0-9_]{1,80}$/.test(error.code)
    ? error.code
    : 'EMBEDDING_PROCESSING_FAILED';
}

function getSafeFailureMessage(error) {
  return `Embedding processing failed (${getSafeFailureCode(error)}).`;
}

export function createProductImageEmbeddingLifecycle({
  repository,
  aiClient,
  storage,
  logger = console,
  onFailure = async () => {},
}) {
  const activeJobs = new Map();

  async function cleanupFiles(storageKeys, { throwOnError = false } = {}) {
    const errors = [];

    for (const storageKey of new Set(storageKeys.filter(Boolean))) {
      try {
        await storage.deleteStoredImage(storageKey);
      } catch (error) {
        errors.push({ storageKey, error });
      }
    }

    if (errors.length === 0) return;

    for (const { storageKey, error } of errors) {
      logger.error('Product image file cleanup failed.', {
        errorName: getSafeErrorName(error),
      });
    }

    if (throwOnError) {
      throw new Error(
        `Failed to clean ${errors.length} product image storage file(s).`
      );
    }
  }

  async function cleanupPromotedImageIfUnreferenced(storageKey) {
    if (!storageKey) return;

    try {
      const imageUrl = storage.getImagePublicUrl(storageKey);
      if (!(await repository.isImageUrlReferenced(imageUrl))) {
        await cleanupFiles([storageKey]);
      }
    } catch (error) {
      logger.error('Could not verify promoted product image references.', {
        errorName: getSafeErrorName(error),
      });
    }
  }

  function schedule(job) {
    if (activeJobs.has(job.productImageId)) {
      throw new AppError(
        409,
        'EMBEDDING_ALREADY_PROCESSING',
        'An embedding task is already processing for this image.'
      );
    }

    const controller = new AbortController();
    const worker = processJob(job, controller.signal).catch((error) => {
      logger.error('Product image embedding worker failed.', {
        productImageId: job.productImageId,
        historyId: job.historyId,
        errorName: getSafeErrorName(error),
      });
    });

    activeJobs.set(job.productImageId, { controller, worker });
    void worker.then(() => {
      if (activeJobs.get(job.productImageId)?.worker === worker) {
        activeJobs.delete(job.productImageId);
      }
    });
  }

  async function scheduleReservedJob(job) {
    try {
      schedule(job);
    } catch (error) {
      let failed;
      try {
        failed = await repository.failJob(
          job,
          getSafeFailureMessage(error)
        );
      } catch (persistError) {
        logger.error('Could not persist Product image scheduling failure.', {
          productImageId: job.productImageId,
          historyId: job.historyId,
          errorName: getSafeErrorName(persistError),
        });
      }

      if (failed && job.pendingImageUrl) {
        await cleanupFiles([job.pendingImageUrl], { throwOnError: true });
      }
      throw error;
    }
  }

  async function processJob(job, signal) {
    let promotedKey;
    let completed = false;
    let oldImageKey;

    try {
      const sourceKey = job.pendingImageUrl
        ?? storage.getProductImageStorageKey(job.imageUrl);
      const image = await storage.readStoredImage(sourceKey);
      const embedding = await aiClient.generateImageEmbedding(
        image.buffer,
        {
          filename: image.filename,
          mimeType: image.mimeType,
          signal,
        }
      );

      if (job.source === 'IMAGE_REPLACED') {
        oldImageKey = storage.getProductImageStorageKey(job.imageUrl);
        promotedKey = await storage.copyPendingImageToProducts(
          job.pendingImageUrl
        );
        const newImageUrl = storage.getImagePublicUrl(promotedKey);
        completed = await repository.completeReplacement(
          job,
          embedding,
          newImageUrl
        );
      } else {
        completed = await repository.completeNewImage(job, embedding);
      }
    } catch (error) {
      let failurePersisted = false;
      try {
        failurePersisted = await repository.failJob(job, getSafeFailureMessage(error));
      } catch (persistError) {
        logger.error('Could not persist product image embedding failure.', {
          productImageId: job.productImageId,
          historyId: job.historyId,
          errorName: getSafeErrorName(persistError),
        });
        await cleanupPromotedImageIfUnreferenced(promotedKey);
        return;
      }

      if (failurePersisted) {
        try {
          await onFailure({
            job,
            errorCode: getSafeFailureCode(error),
          });
        } catch (notificationError) {
          logger.error('Could not schedule Admin embedding-failure notification.', {
            productImageId: job.productImageId,
            historyId: job.historyId,
            errorName: getSafeErrorName(notificationError),
          });
        }
      }

      await cleanupPromotedImageIfUnreferenced(promotedKey);
      if (job.pendingImageUrl) await cleanupFiles([job.pendingImageUrl]);
      logger.warn('Product image embedding failed.', {
        productImageId: job.productImageId,
        historyId: job.historyId,
        errorCode: getSafeFailureCode(error),
      });
      return;
    }

    if (!completed) {
      await cleanupPromotedImageIfUnreferenced(promotedKey);
      if (job.pendingImageUrl) await cleanupFiles([job.pendingImageUrl]);
      return;
    }

    if (job.pendingImageUrl) {
      await cleanupFiles([oldImageKey, job.pendingImageUrl]);
    }
  }

  async function startNewImageEmbedding({
    productImageId,
    triggeredByAdminId = null,
  }) {
    const job = await repository.reserveNewImage({
      productImageId,
      triggeredByAdminId,
    });
    await scheduleReservedJob(job);
    return { historyId: job.historyId };
  }

  async function retryFailedImageEmbedding({
    productImageId,
    triggeredByAdminId = null,
  }) {
    const job = await repository.reserveFailedImageRetry({
      productImageId,
      triggeredByAdminId,
    });
    await scheduleReservedJob(job);
    return { historyId: job.historyId };
  }

  async function startReplacementEmbedding({
    productImageId,
    stagingKey,
    triggeredByAdminId = null,
    makePrimary = false,
  }) {
    let pendingImageKey;

    try {
      pendingImageKey = await storage.finalizeStagedImage(stagingKey, {
        pendingReplacement: true,
      });
      const job = await repository.reserveReplacement({
        productImageId,
        pendingImageKey,
        triggeredByAdminId,
        pendingIsPrimary: makePrimary,
      });
      await scheduleReservedJob(job);
      return { historyId: job.historyId };
    } catch (error) {
      await cleanupFiles([pendingImageKey]);
      try {
        await storage.deleteStagedImage(stagingKey);
      } catch (cleanupError) {
        logger.error('Staged product image cleanup failed.', {
          errorName: getSafeErrorName(cleanupError),
        });
      }
      throw error;
    }
  }

  async function deleteProductImage({
    productImageId,
    replacementPrimaryImageId,
  }) {
    const deletedImage = await repository.deleteProductImage({
      productImageId,
      replacementPrimaryImageId,
    });

    await cleanupDeletedProductImages([{
      ...deletedImage,
      productImageId,
    }]);
  }

  async function cleanupDeletedProductImages(deletedImages) {
    const storageKeys = [];
    for (const image of deletedImages) {
      activeJobs.get(image.productImageId)?.controller.abort();
      storageKeys.push(
        storage.getProductImageStorageKey(image.imageUrl),
        image.pendingImageUrl
      );
    }

    await cleanupFiles(
      storageKeys,
      { throwOnError: true }
    );
  }

  async function initialize() {
    const recoveredPendingKeys = await repository.recoverInterruptedJobs();
    await cleanupFiles(recoveredPendingKeys, { throwOnError: true });
    await storage.cleanupStagedImages();

    const referencedPendingKeys = new Set(
      await repository.listReferencedPendingImageKeys()
    );
    const storedPendingKeys = await storage.listStoredImageKeys('pending');
    await cleanupFiles(
      storedPendingKeys.filter((key) => !referencedPendingKeys.has(key)),
      { throwOnError: true }
    );

    const unstartedImages = await repository.findUnstartedPendingImages();
    // PENDING images without history have not had an embedding attempt yet.
    for (const image of unstartedImages) {
      try {
        await startNewImageEmbedding({ productImageId: image.id });
      } catch (error) {
        if (error?.code !== 'EMBEDDING_NOT_PENDING'
          && error?.code !== 'EMBEDDING_ALREADY_PROCESSING') {
          throw error;
        }
      }
    }
  }

  async function stop() {
    const jobs = [...activeJobs.values()];
    for (const job of jobs) job.controller.abort();
    await Promise.all(jobs.map((job) => job.worker));
  }

  async function waitForIdle() {
    while (activeJobs.size > 0) {
      await Promise.all([...activeJobs.values()].map((job) => job.worker));
    }
  }

  return {
    startNewImageEmbedding,
    retryFailedImageEmbedding,
    startReplacementEmbedding,
    scheduleReservedJob,
    deleteProductImage,
    cleanupDeletedProductImages,
    initialize,
    stop,
    waitForIdle,
  };
}
