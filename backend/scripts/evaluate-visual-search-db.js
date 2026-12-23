import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import {
  DEVELOPMENT_DATABASE_IDENTITY,
  DEVELOPMENT_DATABASE_USERNAME,
  loadDevelopmentEnvironment,
} from '../src/config/development-environment.js';

const MODEL_NAME = 'openai/clip-vit-base-patch32';
const MAX_IMAGES = 200;
const TOP_K_VALUES = [1, 3, 5];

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

async function confirmDevelopmentDatabase() {
  const configuredIdentity = loadDevelopmentEnvironment();
  if (configuredIdentity !== DEVELOPMENT_DATABASE_IDENTITY) {
    throw new Error('Refusing to inspect a database other than the approved Development DB.');
  }
  const prompt = createInterface({ input: stdin, output: stdout });
  let confirmation;
  try {
    confirmation = await prompt.question(
      `Read-only evaluation. Type the exact database identity (${DEVELOPMENT_DATABASE_IDENTITY}) to continue: `
    );
  } finally {
    prompt.close();
  }
  if (confirmation !== DEVELOPMENT_DATABASE_IDENTITY) {
    throw new Error('Evaluation cancelled: database confirmation did not match.');
  }
}

function getRank(rows, productId) {
  const index = rows.findIndex((row) => row.productId === productId);
  return index === -1 ? null : index + 1;
}

function formatScore(value) {
  return Number(value).toFixed(4);
}

async function main() {
  await confirmDevelopmentDatabase();
  const prisma = (await import('../src/config/prisma.js')).default;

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
    const threshold = configuration?.configValue;
    if (
      typeof threshold !== 'number'
      || !Number.isFinite(threshold)
      || threshold < 0
      || threshold > 1
    ) {
      throw new Error('AI_VISUAL_SEARCH_SIMILARITY_THRESHOLD is missing or invalid.');
    }

    const images = await prisma.$queryRaw`
      SELECT
        p.id AS "productId",
        p.product_code AS "productCode",
        p.name AS "productName",
        pi.id AS "productImageId",
        pi.is_primary AS "isPrimary",
        pie.embedding::text AS embedding
      FROM product_images pi
      INNER JOIN products p ON p.id = pi.product_id
      INNER JOIN product_image_embeddings pie ON pie.product_image_id = pi.id
      WHERE
        p.status = 'ACTIVE'
        AND pi.embedding_status = 'SUCCESS'
        AND pie.embedding IS NOT NULL
        AND pie.model_name = ${MODEL_NAME}
      ORDER BY p.product_code, pi.display_order, pi.id
      LIMIT ${MAX_IMAGES}
    `;

    const productImageCounts = new Map();
    for (const image of images) {
      productImageCounts.set(image.productId, (productImageCounts.get(image.productId) ?? 0) + 1);
    }

    console.log(`Database: ${identity.databaseName} as ${identity.userName}`);
    console.log(`Model: ${MODEL_NAME}`);
    console.log(`Configured API threshold: ${threshold.toFixed(3)}`);
    console.log(`Eligible active product images: ${images.length} (limit ${MAX_IMAGES})`);
    console.log(`Products represented: ${productImageCounts.size}`);
    console.log('');
    console.log('Each stored image is used as a query; that exact image is excluded from candidates.');
    console.log('Candidate images are grouped by product using MAX cosine similarity, matching the API ranking rule.');
    console.log('Only products with at least two eligible images can contribute to same-product Top-K accuracy.');
    console.log('');

    const evaluatedQueries = [];
    let queriesWithoutPositiveReference = 0;

    for (const query of images) {
      const vector = parseVector(query.embedding);
      const vectorString = `[${vector.join(',')}]`;
      const rankedProducts = await prisma.$queryRaw`
        WITH matched_images AS (
          SELECT
            p.id AS "productId",
            p.product_code AS "productCode",
            p.name AS "productName",
            1 - (pie.embedding <=> ${vectorString}::vector) AS similarity
          FROM product_image_embeddings pie
          INNER JOIN product_images pi ON pi.id = pie.product_image_id
          INNER JOIN products p ON p.id = pi.product_id
          WHERE
            p.status = 'ACTIVE'
            AND pi.embedding_status = 'SUCCESS'
            AND pie.embedding IS NOT NULL
            AND pie.model_name = ${MODEL_NAME}
            AND pi.id <> ${query.productImageId}::uuid
        ),
        ranked_products AS (
          SELECT
            "productId",
            "productCode",
            "productName",
            MAX(similarity) AS similarity
          FROM matched_images
          GROUP BY "productId", "productCode", "productName"
        )
        SELECT "productId", "productCode", "productName", similarity
        FROM ranked_products
        ORDER BY similarity DESC, "productCode" ASC
      `;

      const apiEligibleProducts = rankedProducts.filter(
        (product) => Number(product.similarity) >= threshold
      );
      const hasPositiveReference = (productImageCounts.get(query.productId) ?? 0) > 1;
      const label = `${query.productCode} | ${query.productName} | image=${query.productImageId}`;
      const topCandidates = rankedProducts.slice(0, 5)
        .map((product, index) => `${index + 1}.${product.productCode}=${formatScore(product.similarity)}`)
        .join('  ');

      if (!hasPositiveReference) {
        queriesWithoutPositiveReference += 1;
        console.log(`NOT_EVALUABLE | ${label}`);
        console.log(`  Top candidates (different products only): ${topCandidates || 'none'}`);
        console.log(
          `  API threshold: ${apiEligibleProducts.length} candidate product(s) pass; `
          + `best=${rankedProducts.length ? formatScore(rankedProducts[0].similarity) : 'n/a'}`
        );
        continue;
      }

      const rank = getRank(rankedProducts, query.productId);
      const apiRank = getRank(apiEligibleProducts, query.productId);
      evaluatedQueries.push({ rank, apiRank });
      console.log(
        `${rank === 1 ? 'TOP1' : rank !== null && rank <= 5 ? 'TOP5' : 'MISS'} | ${label} | `
        + `same-product-rank=${rank ?? 'not returned'} | API-rank-at-threshold=${apiRank ?? 'not returned'}`
      );
      console.log(`  Top candidates: ${topCandidates || 'none'}`);
    }

    console.log('');
    console.log('Evaluation summary');
    console.log(`Queries inspected: ${images.length}`);
    console.log(`Queries with another image of the same product: ${evaluatedQueries.length}`);
    console.log(`Queries without a same-product reference: ${queriesWithoutPositiveReference}`);

    if (evaluatedQueries.length > 0) {
      for (const k of TOP_K_VALUES) {
        const hits = evaluatedQueries.filter((query) => query.rank !== null && query.rank <= k).length;
        const apiHits = evaluatedQueries.filter((query) => query.apiRank !== null && query.apiRank <= k).length;
        console.log(
          `Top-${k} accuracy (all ranked candidates): ${hits}/${evaluatedQueries.length} `
          + `(${(hits / evaluatedQueries.length * 100).toFixed(1)}%)`
        );
        console.log(
          `Top-${k} availability after configured threshold: ${apiHits}/${evaluatedQueries.length} `
          + `(${(apiHits / evaluatedQueries.length * 100).toFixed(1)}%)`
        );
      }
      const mrr = evaluatedQueries.reduce(
        (total, query) => total + (query.rank ? 1 / query.rank : 0),
        0
      ) / evaluatedQueries.length;
      console.log(`Mean reciprocal rank: ${mrr.toFixed(4)}`);
    } else {
      console.log('Top-K accuracy: not measurable; add at least two distinct images to each product being evaluated.');
    }

    console.log('');
    console.log('Limitations: database-image queries are a retrieval proxy, not a substitute for testing real customer-uploaded photos.');
    console.log('This evaluation is read-only. It does not update embeddings, products, or system configuration.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
