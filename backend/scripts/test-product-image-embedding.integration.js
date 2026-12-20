import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

import {
  DEVELOPMENT_DATABASE_IDENTITY,
  DEVELOPMENT_DATABASE_USERNAME,
  loadDevelopmentEnvironment,
} from '../src/config/development-environment.js';

const MODEL_NAME = 'openai/clip-vit-base-patch32';
const CASES = [
  'Two workers reserve the same ProductImage',
  'PROCESSING history partial unique index',
  'Concurrent replacements on one Product',
  'Recover abandoned PROCESSING jobs',
  'Delete ProductImage while its worker is processing',
  'Failed replacement preserves imageUrl and vector',
  'Successful replacement swaps imageUrl and vector atomically',
];

const outcome = { pass: 0, fail: 0, blocked: 0 };
const fixture = {
  categories: [],
  teams: [],
  products: [],
  images: [],
};
const runToken = randomUUID().replaceAll('-', '');
let productCounter = 0;
let prisma;
let repository;
let storage;

class BlockedTestError extends Error {}

function safeDiagnostic(error) {
  const name = error?.name ?? 'Error';
  const code = typeof error?.code === 'string' ? ` ${error.code}` : '';
  const message = String(error?.message ?? 'No diagnostic message.')
    .replace(/postgres(?:ql)?:\/\/[^\s"'`]+/gi, '[redacted connection string]')
    .slice(0, 400);

  return `${name}${code}: ${message}`;
}

function record(status, name, detail = '') {
  outcome[status] += 1;
  console.log(`${status.toUpperCase()}: ${name}${detail ? ` — ${detail}` : ''}`);
}

async function runCase(name, callback) {
  try {
    await callback();
    record('pass', name);
  } catch (error) {
    record(
      error instanceof BlockedTestError ? 'blocked' : 'fail',
      name,
      safeDiagnostic(error)
    );
  }
}

async function verifyDevelopmentDatabase() {
  const configuredIdentity = loadDevelopmentEnvironment();
  assert.equal(configuredIdentity, DEVELOPMENT_DATABASE_IDENTITY);

  const prismaModule = await import('../src/config/prisma.js');
  prisma = prismaModule.default;
  const repositoryModule = await import(
    '../src/services/product-image-embedding.repository.js'
  );
  const storageModule = await import('../src/services/image-storage.service.js');
  const lifecycleModule = await import(
    '../src/services/product-image-embedding.lifecycle.js'
  );

  repository = repositoryModule.createProductImageEmbeddingRepository(prisma);
  storage = storageModule;

  const rows = await prisma.$queryRaw`
    SELECT
      current_database() AS "databaseName",
      current_user AS "userName"
  `;
  const identity = rows[0];

  assert.equal(identity?.databaseName, 'nnkb_football_shop_dev');
  assert.equal(identity?.userName, DEVELOPMENT_DATABASE_USERNAME);

  record(
    'pass',
    'Development Guard / database identity preflight',
    'localhost:5433/nnkb_football_shop_dev as nnkb_dev_user'
  );

  return lifecycleModule.createProductImageEmbeddingLifecycle;
}

async function createFixtureRoot() {
  const categoryId = randomUUID();
  const teamId = randomUUID();

  fixture.categories.push(categoryId);
  fixture.teams.push(teamId);

  await prisma.category.create({
    data: {
      id: categoryId,
      name: `P332 E2E Category ${runToken}`,
      normalizedName: `p332-e2e-category-${runToken}`,
      status: 'ACTIVE',
    },
  });

  await prisma.team.create({
    data: {
      id: teamId,
      name: `P332 E2E Team ${runToken}`,
      normalizedName: `p332-e2e-team-${runToken}`,
      status: 'ACTIVE',
    },
  });
}

async function createProduct(label) {
  const id = randomUUID();
  productCounter += 1;
  const productCode = `P332-${runToken.slice(0, 10)}-${productCounter}`;
  fixture.products.push({ id, productCode });

  const product = await prisma.product.create({
    data: {
      id,
      productCode,
      name: `P3.3.2 E2E ${label} ${runToken.slice(0, 8)}`,
      categoryId: fixture.categories[0],
      teamId: fixture.teams[0],
      shirtType: 'HOME',
      price: 0,
      status: 'ACTIVE',
    },
  });

  return product;
}

async function createImage(product, {
  status = 'PENDING',
  isPrimary = false,
  pendingImageUrl = null,
} = {}) {
  const id = randomUUID();
  fixture.images.push(id);
  const storageKey = `products/${randomUUID()}.jpg`;

  return prisma.productImage.create({
    data: {
      id,
      productId: product.id,
      imageUrl: storage.getImagePublicUrl(storageKey),
      pendingImageUrl,
      isPrimary,
      displayOrder: fixture.images.length - 1,
      embeddingStatus: status,
    },
  });
}

async function insertVector(productImageId, value) {
  const vector = `[${Array(512).fill(value).join(',')}]`;
  await prisma.$executeRaw`
    INSERT INTO product_image_embeddings (
      id,
      product_image_id,
      embedding,
      model_name,
      updated_at
    )
    VALUES (
      ${randomUUID()}::uuid,
      ${productImageId}::uuid,
      ${vector}::vector,
      ${MODEL_NAME},
      NOW()
    )
  `;
}

async function getImageState(productImageId) {
  const rows = await prisma.$queryRaw`
    SELECT
      pi.image_url AS "imageUrl",
      pi.pending_image_url AS "pendingImageUrl",
      pi.embedding_status::text AS "embeddingStatus",
      pie.embedding::text AS embedding,
      pie.model_name AS "modelName"
    FROM product_images pi
    LEFT JOIN product_image_embeddings pie
      ON pie.product_image_id = pi.id
    WHERE pi.id = ${productImageId}::uuid
  `;

  return rows[0] ?? null;
}

function createTestStorage() {
  let pendingNumber = 0;
  const deletedKeys = [];

  return {
    ...storage,
    deletedKeys,
    async finalizeStagedImage() {
      pendingNumber += 1;
      return `pending/${randomUUID()}.jpg`;
    },
    async deleteStagedImage() {},
    async readStoredImage(storageKey) {
      return {
        buffer: Buffer.from(storageKey),
        filename: storageKey.split('/').pop(),
        mimeType: 'image/jpeg',
      };
    },
    async copyPendingImageToProducts() {
      return `products/${randomUUID()}.jpg`;
    },
    async deleteStoredImage(storageKey) {
      deletedKeys.push(storageKey);
    },
  };
}

function makeEmbedding(value) {
  return {
    embedding: Array(512).fill(value),
    modelName: MODEL_NAME,
    dimensions: 512,
  };
}

function makeLifecycle(aiClient, createLifecycle) {
  return createLifecycle({
    repository,
    aiClient,
    storage: createTestStorage(),
    logger: {
      error() {},
      warn() {},
    },
  });
}

async function createProcessingHistory(productImageId, source) {
  return prisma.embeddingHistory.create({
    data: {
      productImageId,
      source,
      status: 'PROCESSING',
      startedAt: new Date(Date.now() - 10_000),
    },
  });
}

async function verifyConcurrentNewImageReservation() {
  const product = await createProduct('same-image-reservation');
  const image = await createImage(product);

  const results = await Promise.allSettled([
    repository.reserveNewImage({ productImageId: image.id }),
    repository.reserveNewImage({ productImageId: image.id }),
  ]);
  const successes = results.filter((result) => result.status === 'fulfilled');
  const failures = results.filter((result) => result.status === 'rejected');

  assert.equal(successes.length, 1);
  assert.equal(failures.length, 1);
  assert.ok(
    ['EMBEDDING_NOT_PENDING', 'EMBEDDING_ALREADY_PROCESSING']
      .includes(failures[0].reason.code)
  );
  assert.equal(
    await prisma.embeddingHistory.count({
      where: { productImageId: image.id, status: 'PROCESSING' },
    }),
    1
  );
  assert.equal((await getImageState(image.id)).embeddingStatus, 'PROCESSING');
  await repository.failJob(
    successes[0].value,
    'Integration reservation released after assertions.'
  );
}

async function verifyPartialUniqueIndex() {
  const product = await createProduct('partial-unique-index');
  const image = await createImage(product);
  let duplicateError;

  await assert.rejects(
    prisma.$transaction(async (tx) => {
      const createHistory = () => tx.embeddingHistory.create({
        data: {
          productImageId: image.id,
          source: 'IMAGE_CREATED',
          status: 'PROCESSING',
          startedAt: new Date(),
        },
      });

      await createHistory();
      try {
        await createHistory();
      } catch (error) {
        duplicateError = error;
        throw error;
      }

      throw new Error('The partial unique index allowed a duplicate PROCESSING history.');
    })
  );

  assert.ok(duplicateError, 'The duplicate history insert must fail at the database.');
  assert.ok(
    duplicateError.code === 'P2002'
      || /uq_embedding_history_one_processing/i.test(duplicateError.message),
    safeDiagnostic(duplicateError)
  );
  assert.equal(
    await prisma.embeddingHistory.count({
      where: { productImageId: image.id },
    }),
    0,
    'The failed transaction must roll back its first history insert.'
  );
}

async function verifyConcurrentReplacements() {
  const product = await createProduct('replacement-lock');
  const primary = await createImage(product, {
    status: 'SUCCESS',
    isPrimary: true,
  });
  const first = await createImage(product, { status: 'SUCCESS' });
  const second = await createImage(product, { status: 'SUCCESS' });
  await insertVector(primary.id, 0.1);
  await insertVector(first.id, 0.2);
  await insertVector(second.id, 0.3);

  const results = await Promise.allSettled([
    repository.reserveReplacement({
      productImageId: first.id,
      pendingImageKey: `pending/${randomUUID()}.jpg`,
    }),
    repository.reserveReplacement({
      productImageId: second.id,
      pendingImageKey: `pending/${randomUUID()}.jpg`,
    }),
  ]);
  const successes = results.filter((result) => result.status === 'fulfilled');
  const failures = results.filter((result) => result.status === 'rejected');

  assert.equal(successes.length, 1);
  assert.equal(failures.length, 1);
  assert.equal(
    failures[0].reason.code,
    'PRODUCT_REPLACEMENT_ALREADY_PROCESSING'
  );
  assert.equal(
    await prisma.productImage.count({
      where: {
        productId: product.id,
        pendingImageUrl: { not: null },
      },
    }),
    1
  );
  assert.equal(
    await prisma.embeddingHistory.count({
      where: {
        productImageId: { in: [first.id, second.id] },
        status: 'PROCESSING',
      },
    }),
    1
  );
  await repository.failJob(
    successes[0].value,
    'Integration replacement reservation released after assertions.'
  );
}

async function verifyInterruptedJobRecovery() {
  const activeJobsOutsideFixture = await prisma.embeddingHistory.findMany({
    where: {
      status: 'PROCESSING',
      productImageId: { notIn: fixture.images },
    },
    select: { id: true },
    take: 1,
  });
  if (activeJobsOutsideFixture.length) {
    throw new BlockedTestError(
      'Existing non-test PROCESSING jobs found; recovery was not run to avoid changing them.'
    );
  }

  const product = await createProduct('recovery');
  const newImage = await createImage(product, { status: 'PROCESSING' });
  const replacementKey = `pending/${randomUUID()}.jpg`;
  const replacementImage = await createImage(product, {
    status: 'SUCCESS',
    pendingImageUrl: replacementKey,
  });
  await insertVector(replacementImage.id, 0.4);
  const newHistory = await createProcessingHistory(newImage.id, 'IMAGE_CREATED');
  const replacementHistory = await createProcessingHistory(
    replacementImage.id,
    'IMAGE_REPLACED'
  );

  const stalePendingKeys = await repository.recoverInterruptedJobs();
  const newImageState = await getImageState(newImage.id);
  const replacementState = await getImageState(replacementImage.id);

  assert.ok(stalePendingKeys.includes(replacementKey));
  assert.equal(newImageState.embeddingStatus, 'FAILED');
  assert.equal(
    (await prisma.embeddingHistory.findUnique({ where: { id: newHistory.id } })).status,
    'FAILED'
  );
  assert.equal(replacementState.embeddingStatus, 'SUCCESS');
  assert.equal(replacementState.pendingImageUrl, null);
  assert.ok(replacementState.embedding);
  assert.equal(
    (await prisma.embeddingHistory.findUnique({
      where: { id: replacementHistory.id },
    })).status,
    'FAILED'
  );
}

async function verifyDeleteDuringProcessing(createLifecycle) {
  const product = await createProduct('delete-race');
  await createImage(product, { status: 'SUCCESS', isPrimary: true });
  const image = await createImage(product);
  const gate = {};
  gate.promise = new Promise((resolve) => {
    gate.resolve = resolve;
  });
  let signal;
  let signalStarted;
  const started = new Promise((resolve) => {
    signalStarted = resolve;
  });
  const lifecycle = makeLifecycle({
    generateImageEmbedding(_buffer, options) {
      signal = options.signal;
      signalStarted();
      return gate.promise;
    },
  }, createLifecycle);

  await lifecycle.startNewImageEmbedding({ productImageId: image.id });
  await started;
  await lifecycle.deleteProductImage({ productImageId: image.id });
  assert.equal(signal.aborted, true);

  gate.resolve(makeEmbedding(0.55));
  await lifecycle.waitForIdle();

  assert.equal(await prisma.productImage.findUnique({ where: { id: image.id } }), null);
  assert.equal(
    await prisma.embeddingHistory.count({ where: { productImageId: image.id } }),
    0
  );
  assert.equal(
    await prisma.productImageEmbedding.count({
      where: { productImageId: image.id },
    }),
    0
  );
}

async function verifyFailedReplacement(createLifecycle) {
  const product = await createProduct('replacement-failure');
  await createImage(product, { status: 'SUCCESS', isPrimary: true });
  const image = await createImage(product, { status: 'SUCCESS' });
  await insertVector(image.id, 0.625);
  const before = await getImageState(image.id);
  const testStorage = createTestStorage();
  const lifecycle = createLifecycle({
    repository,
    storage: { ...storage, ...testStorage },
    aiClient: {
      async generateImageEmbedding() {
        const error = new Error('Mock embedding failure.');
        error.code = 'AI_SERVICE_UNAVAILABLE';
        throw error;
      },
    },
    logger: { error() {}, warn() {} },
  });

  await lifecycle.startReplacementEmbedding({
    productImageId: image.id,
    stagingKey: '.staging/mock-replacement.jpg',
  });
  await lifecycle.waitForIdle();

  const after = await getImageState(image.id);
  assert.equal(after.imageUrl, before.imageUrl);
  assert.equal(after.embedding, before.embedding);
  assert.equal(after.embeddingStatus, 'SUCCESS');
  assert.equal(after.pendingImageUrl, null);
  assert.ok(testStorage.deletedKeys.some((key) => key.startsWith('pending/')));
  assert.equal(
    (await prisma.embeddingHistory.findFirst({
      where: { productImageId: image.id },
      orderBy: { startedAt: 'desc' },
    })).status,
    'FAILED'
  );
}

async function verifySuccessfulReplacement(createLifecycle) {
  const product = await createProduct('replacement-success');
  await createImage(product, { status: 'SUCCESS', isPrimary: true });
  const image = await createImage(product, { status: 'SUCCESS' });
  await insertVector(image.id, 0.125);
  const before = await getImageState(image.id);
  const testStorage = createTestStorage();
  const lifecycle = createLifecycle({
    repository,
    storage: { ...storage, ...testStorage },
    aiClient: {
      async generateImageEmbedding() {
        return makeEmbedding(0.875);
      },
    },
    logger: { error() {}, warn() {} },
  });

  await lifecycle.startReplacementEmbedding({
    productImageId: image.id,
    stagingKey: '.staging/mock-replacement.jpg',
  });
  await lifecycle.waitForIdle();

  const after = await getImageState(image.id);
  assert.notEqual(after.imageUrl, before.imageUrl);
  assert.equal(after.pendingImageUrl, null);
  assert.equal(after.embeddingStatus, 'SUCCESS');
  assert.notEqual(after.embedding, before.embedding);
  assert.equal(after.modelName, MODEL_NAME);
  assert.equal(
    (await prisma.embeddingHistory.findFirst({
      where: { productImageId: image.id },
      orderBy: { startedAt: 'desc' },
    })).status,
    'SUCCESS'
  );
  assert.ok(testStorage.deletedKeys.includes(
    storage.getProductImageStorageKey(before.imageUrl)
  ));
}

async function cleanupFixture() {
  const ids = {
    images: [...fixture.images],
    products: fixture.products.map(({ id }) => id),
    teams: [...fixture.teams],
    categories: [...fixture.categories],
  };

  try {
    await prisma.$transaction(async (tx) => {
      if (ids.images.length) {
        await tx.productImage.deleteMany({
          where: { id: { in: ids.images } },
        });
      }
      if (ids.products.length) {
        await tx.product.deleteMany({
          where: { id: { in: ids.products } },
        });
      }
      if (ids.teams.length) {
        await tx.team.deleteMany({ where: { id: { in: ids.teams } } });
      }
      if (ids.categories.length) {
        await tx.category.deleteMany({ where: { id: { in: ids.categories } } });
      }
    });

    const remaining = await Promise.all([
      prisma.productImage.count({ where: { id: { in: ids.images } } }),
      prisma.product.count({ where: { id: { in: ids.products } } }),
      prisma.team.count({ where: { id: { in: ids.teams } } }),
      prisma.category.count({ where: { id: { in: ids.categories } } }),
    ]);

    if (remaining.some((count) => count !== 0)) {
      throw new Error(`Test-owned rows remain after cleanup: ${remaining.join(',')}.`);
    }

    record('pass', 'Test fixture cleanup', 'Generated IDs only; no unrelated rows selected.');
  } catch (error) {
    record(
      'fail',
      'Test fixture cleanup',
      `${safeDiagnostic(error)}; owned IDs=${JSON.stringify(ids)}`
    );
  }
}

async function main() {
  let createLifecycle;

  try {
    createLifecycle = await verifyDevelopmentDatabase();
  } catch (error) {
    record('blocked', 'Development Guard / database identity preflight', safeDiagnostic(error));
    for (const name of CASES) {
      record('blocked', name, 'Dev DB preflight did not pass; no test writes were attempted.');
    }
    process.exitCode = 1;
    return;
  }

  try {
    await createFixtureRoot();
  } catch (error) {
    record('blocked', 'Test fixture setup', safeDiagnostic(error));
    for (const name of CASES) {
      record('blocked', name, 'Required isolated Dev DB fixture could not be created.');
    }
    await cleanupFixture();
    process.exitCode = 1;
    return;
  }

  await runCase(CASES[0], verifyConcurrentNewImageReservation);
  await runCase(CASES[1], verifyPartialUniqueIndex);
  await runCase(CASES[2], verifyConcurrentReplacements);
  await runCase(CASES[3], verifyInterruptedJobRecovery);
  await runCase(CASES[4], () => verifyDeleteDuringProcessing(createLifecycle));
  await runCase(CASES[5], () => verifyFailedReplacement(createLifecycle));
  await runCase(CASES[6], () => verifySuccessfulReplacement(createLifecycle));

  await cleanupFixture();
  process.exitCode = outcome.fail || outcome.blocked ? 1 : 0;
}

try {
  await main();
} catch (error) {
  record('fail', 'Integration harness', safeDiagnostic(error));
  process.exitCode = 1;
} finally {
  if (prisma) {
    await prisma.$disconnect().catch((error) => {
      record('fail', 'Prisma disconnect', safeDiagnostic(error));
      process.exitCode = 1;
    });
  }

  console.log(
    `SUMMARY: PASS=${outcome.pass} FAIL=${outcome.fail} BLOCKED=${outcome.blocked}`
  );
}
