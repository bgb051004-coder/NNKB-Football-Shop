import { createInterface } from 'node:readline/promises';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stdin, stdout } from 'node:process';

import {
  DEVELOPMENT_DATABASE_IDENTITY,
  DEVELOPMENT_DATABASE_USERNAME,
  loadDevelopmentEnvironment,
} from '../src/config/development-environment.js';

const MODEL_NAME = 'openai/clip-vit-base-patch32';
const REQUEST_DEADLINE_MS = 30_000;
const backendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fixtureDirectory = resolve(
  backendDirectory,
  '../ai-service/test/fixtures/visual-search',
);

const FIXTURES = [
  { path: 'positive/productA/query.jpg', label: 'POSITIVE_CONTROL' },
  { path: 'positive/productB/query.jpg', label: 'POSITIVE_CONTROL' },
  { path: 'positive/productC/query.jpg', label: 'OUT_OF_CATALOG_JERSEY' },
  ...[1, 2, 3, 4].map((index) => ({
    path: `positive/hard-negative/negative_${String(index).padStart(2, '0')}.jpg`,
    label: 'OUT_OF_CATALOG_JERSEY',
  })),
  { path: 'positive/unrelated/unrelated_01.jpg', label: 'UNRELATED_IMAGE' },
];

async function confirmDevelopmentDatabase() {
  const configuredIdentity = loadDevelopmentEnvironment();
  if (configuredIdentity !== DEVELOPMENT_DATABASE_IDENTITY) {
    throw new Error('Refusing to evaluate a database other than the approved Development DB.');
  }

  const prompt = createInterface({ input: stdin, output: stdout });
  let confirmation;
  try {
    confirmation = await prompt.question(
      `Read-only fixture evaluation. Type the exact database identity (${DEVELOPMENT_DATABASE_IDENTITY}) to continue: `,
    );
  } finally {
    prompt.close();
  }

  if (confirmation !== DEVELOPMENT_DATABASE_IDENTITY) {
    throw new Error('Evaluation cancelled: database confirmation did not match.');
  }
}

function describeCandidates(products) {
  if (products.length === 0) return 'none';
  return products.map((product, index) => (
    `${index + 1}.${product.productCode}=${product.name}`
  )).join(' | ');
}

async function main() {
  await confirmDevelopmentDatabase();

  const [
    { default: prisma },
    { generateImageEmbedding },
    { searchProductsByImage },
  ] = await Promise.all([
    import('../src/config/prisma.js'),
    import('../src/services/ai-embedding.service.js'),
    import('../src/modules/ai/visual-search.service.js'),
  ]);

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

    const configuration = await prisma.systemConfiguration.findUnique({
      where: { configKey: 'AI_VISUAL_SEARCH_SIMILARITY_THRESHOLD' },
      select: { configValue: true },
    });
    if (
      typeof configuration?.configValue !== 'number'
      || !Number.isFinite(configuration.configValue)
      || configuration.configValue < 0
      || configuration.configValue > 1
    ) {
      throw new Error('AI_VISUAL_SEARCH_SIMILARITY_THRESHOLD is missing or invalid.');
    }

    console.log(`Database: ${identity.databaseName} as ${identity.userName}`);
    console.log(`Model: ${MODEL_NAME}`);
    console.log(`Configured CLIP threshold: ${configuration.configValue.toFixed(3)}`);
    console.log('Evaluation path: fixture upload -> AI Service embedding -> production searchProductsByImage().');
    console.log('Production path: CLIP jersey-type gate (margin >= 0.05), then CLIP/HSV catalog ranking, 60-image cap, score-gap filter and top-3 limit.');
    console.log('No fixture image is inserted into storage or the database.');
    console.log('');

    const summary = {
      positive: { total: 0, withCandidates: 0 },
      hardNegative: { total: 0, withCandidates: 0 },
      unrelated: { total: 0, withCandidates: 0 },
    };

    for (const fixture of FIXTURES) {
      const imagePath = resolve(fixtureDirectory, fixture.path);
      const imageBuffer = await readFile(imagePath);
      const filename = fixture.path.split('/').pop();
      const mimeType = 'image/jpeg';

      const embeddingResult = await generateImageEmbedding(imageBuffer, {
        filename,
        mimeType,
      });
      if (
        embeddingResult.modelName !== MODEL_NAME
        || embeddingResult.dimensions !== 512
        || embeddingResult.embedding.length !== 512
      ) {
        throw new Error(`AI Service returned an unexpected embedding for ${fixture.path}.`);
      }

      const jerseyMargin = embeddingResult.jerseyMargin;
      const isJersey = Number.isFinite(jerseyMargin) && jerseyMargin >= 0.05;
      const products = isJersey
        ? await searchProductsByImage(
          embeddingResult.embedding,
          Date.now() + REQUEST_DEADLINE_MS,
          prisma,
          { queryImageBuffer: imageBuffer },
        )
        : [];

      const bucket = fixture.label === 'POSITIVE_CONTROL'
        ? 'positive'
        : fixture.label === 'UNRELATED_IMAGE'
          ? 'unrelated'
          : 'hardNegative';
      summary[bucket].total += 1;
      if (products.length > 0) summary[bucket].withCandidates += 1;

      const status = products.length > 0 ? 'CANDIDATES_RETURNED' : 'NO_CANDIDATES';
      console.log(`${status} | ${fixture.label} | ${fixture.path}`);
      console.log(`  Jersey margin: ${jerseyMargin.toFixed(6)} | gate: ${isJersey ? 'ACCEPT' : 'REJECT'} (>= 0.050000)`);
      console.log(`  API products: ${products.length}`);
      console.log(`  Top results: ${describeCandidates(products)}`);
    }

    console.log('');
    console.log('Fixture evaluation summary');
    console.log(`Positive controls with candidates: ${summary.positive.withCandidates}/${summary.positive.total}`);
    console.log(`Out-of-catalog jerseys with candidates: ${summary.hardNegative.withCandidates}/${summary.hardNegative.total}`);
    console.log(`Unrelated images with candidates: ${summary.unrelated.withCandidates}/${summary.unrelated.total}`);
    console.log('');
    console.log('Jersey gate is a provisional type classifier, not a catalog-match confidence score or calibrated probability.');
    console.log('Interpretation: candidate presence is an API retrieval outcome, not proof of a correct match.');
    console.log('Positive controls have no verified product-code mapping to this Development catalog.');
    console.log('Out-of-catalog and unrelated candidate counts are rejection diagnostics; manually inspect returned products before changing thresholds.');
    console.log('This evaluation is read-only. It does not update products, embeddings, images or configuration.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  const code = typeof error?.code === 'string' && /^[A-Z0-9_]{1,80}$/.test(error.code)
    ? error.code
    : null;
  console.error(code ? `Fixture evaluation failed (${code}).` : (error.message || error));
  process.exitCode = 1;
});
