import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

import {
  DEVELOPMENT_DATABASE_IDENTITY,
  DEVELOPMENT_DATABASE_USERNAME,
  loadDevelopmentEnvironment,
} from '../src/config/development-environment.js';

const MODEL_NAME = 'openai/clip-vit-base-patch32';
const MAX_IMAGES = 200;

function parseVector(value) {
  if (typeof value !== 'string' || !value.startsWith('[') || !value.endsWith(']')) {
    throw new Error('Database returned an invalid pgvector value.');
  }
  const values = value.slice(1, -1).split(',').map(Number);
  if (values.length !== 512 || !values.every(Number.isFinite)) {
    throw new Error('Database returned an invalid 512-dimensional vector.');
  }
  return values;
}

function cosineSimilarity(left, right) {
  let dot = 0;
  let leftNorm = 0;
  let rightNorm = 0;
  for (let index = 0; index < left.length; index += 1) {
    dot += left[index] * right[index];
    leftNorm += left[index] ** 2;
    rightNorm += right[index] ** 2;
  }
  if (leftNorm === 0 || rightNorm === 0) {
    throw new Error('Cannot compare a zero embedding vector.');
  }
  return dot / Math.sqrt(leftNorm * rightNorm);
}

async function confirmDevelopmentDatabase() {
  const identity = loadDevelopmentEnvironment();
  if (identity !== DEVELOPMENT_DATABASE_IDENTITY) {
    throw new Error('Refusing to inspect a database other than the approved Development DB.');
  }
  const prompt = createInterface({ input: stdin, output: stdout });
  let confirmation;
  try {
    confirmation = await prompt.question(
      `Read-only diagnostic. Type the exact database identity (${DEVELOPMENT_DATABASE_IDENTITY}) to continue: `
    );
  } finally {
    prompt.close();
  }
  if (confirmation !== DEVELOPMENT_DATABASE_IDENTITY) {
    throw new Error('Diagnostic cancelled: database confirmation did not match.');
  }
}

async function main() {
  await confirmDevelopmentDatabase();
  const prisma = (await import('../src/config/prisma.js')).default;
  const storage = await import('../src/services/image-storage.service.js');
  const { generateImageEmbedding } = await import('../src/services/ai-embedding.service.js');

  try {
    const identityRows = await prisma.$queryRaw`
      SELECT current_database() AS "databaseName", current_user AS "userName"
    `;
    const identity = identityRows[0];
    if (
      identity?.databaseName !== 'nnkb_football_shop_dev'
      || identity?.userName !== DEVELOPMENT_DATABASE_USERNAME
    ) {
      throw new Error('Connected database identity does not match the approved Development DB.');
    }

    const rows = await prisma.$queryRaw`
      SELECT
        p.product_code AS "productCode",
        p.name AS "productName",
        pi.id AS "productImageId",
        pi.image_url AS "imageUrl",
        pi.is_primary AS "isPrimary",
        pi.embedding_status::text AS "embeddingStatus",
        pie.embedding::text AS embedding,
        pie.model_name AS "modelName",
        pie.updated_at AS "embeddingUpdatedAt"
      FROM product_images pi
      INNER JOIN products p ON p.id = pi.product_id
      LEFT JOIN product_image_embeddings pie ON pie.product_image_id = pi.id
      WHERE p.status = 'ACTIVE'
      ORDER BY p.product_code, pi.display_order, pi.id
      LIMIT ${MAX_IMAGES}
    `;

    console.log(`Database: ${identity.databaseName} as ${identity.userName}`);
    console.log(`Active product images inspected: ${rows.length} (limit ${MAX_IMAGES})`);
    console.log('Comparing stored vectors with fresh embeddings from the exact stored image files.');
    console.log('');

    let checked = 0;
    let missing = 0;
    let failed = 0;
    const results = [];

    for (const row of rows) {
      const label = `${row.productCode} | ${row.productName} | ${row.productImageId}`;
      if (
        row.embeddingStatus !== 'SUCCESS'
        || !row.embedding
        || row.modelName !== MODEL_NAME
      ) {
        missing += 1;
        console.log(`SKIP | ${label} | status=${row.embeddingStatus} | model=${row.modelName ?? 'missing'}`);
        continue;
      }

      try {
        const storageKey = storage.getProductImageStorageKey(row.imageUrl);
        const storedImage = await storage.readStoredImage(storageKey);
        const fresh = await generateImageEmbedding(storedImage.buffer, {
          filename: storedImage.filename,
          mimeType: storedImage.mimeType,
        });
        const storedVector = parseVector(row.embedding);
        const similarity = cosineSimilarity(storedVector, fresh.embedding);
        checked += 1;
        results.push({ ...row, similarity });
        const status = similarity >= 0.999 ? 'MATCH' : similarity >= 0.99 ? 'DRIFT' : 'MISMATCH';
        console.log(
          `${status} | ${label} | primary=${row.isPrimary} | stored-vs-fresh=${similarity.toFixed(6)} | updated=${row.embeddingUpdatedAt?.toISOString?.() ?? 'unknown'}`
        );
      } catch (error) {
        failed += 1;
        console.log(`ERROR | ${label} | ${error.code ?? error.name ?? 'Error'}`);
      }
    }

    const mismatches = results.filter((row) => row.similarity < 0.99);
    console.log('');
    console.log('Summary');
    console.log(`Checked: ${checked}`);
    console.log(`Missing / non-current model: ${missing}`);
    console.log(`Read or embedding errors: ${failed}`);
    console.log(`Stored-vs-fresh below 0.99: ${mismatches.length}`);
    console.log('Expected: near 1.000000 when stored file, model and preprocessing are unchanged.');
    console.log('This diagnostic does not update or delete any database row.');
    if (mismatches.length > 0) process.exitCode = 2;
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
