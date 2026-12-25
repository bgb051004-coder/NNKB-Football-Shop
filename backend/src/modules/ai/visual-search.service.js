import { Prisma } from '@prisma/client';
import prisma from '../../config/prisma.js';
import * as imageStorage from '../../services/image-storage.service.js';
import { productSelect, sanitizeProduct } from '../products/public-product.service.js';

import {
  getVisualSearchThreshold,
} from './ai.service.js';
import {
  colorHistogramSimilarity,
  createColorHistogram,
} from './visual-search-color.service.js';

const EMBEDDING_DIMENSIONS = 512;
const MAX_RESULTS = 3;
const MAX_CANDIDATE_IMAGES = 60;
const CLIP_WEIGHT = 0.7;
const COLOR_WEIGHT = 0.3;
const MAX_SCORE_GAP = 0.16;
const DB_TIMEOUT_MARGIN = 1000;

async function mapWithConcurrency(items, concurrency, callback) {
  const results = Array(items.length);
  let nextIndex = 0;

  async function worker() {
    while (true) {
      const index = nextIndex;
      nextIndex += 1;
      if (index >= items.length) return;
      results[index] = await callback(items[index], index);
    }
  }

  await Promise.all(
    Array.from(
      { length: Math.min(concurrency, items.length) },
      () => worker(),
    ),
  );

  return results;
}

async function rankCandidateImages(candidateImages, queryHistogram, minBestSimilarity) {
  if (!candidateImages.some(({ similarity }) => similarity >= minBestSimilarity)) return [];

  const scoredImages = await mapWithConcurrency(
    candidateImages,
    6,
    async (candidate) => {
      let colorSimilarity = null;

      if (queryHistogram && candidate.imageUrl) {
        try {
          const storageKey = imageStorage.getProductImageStorageKey(
            candidate.imageUrl,
          );
          const storedImage = await imageStorage.readStoredImage(storageKey);
          const candidateHistogram = await createColorHistogram(storedImage.buffer);
          colorSimilarity = colorHistogramSimilarity(
            queryHistogram,
            candidateHistogram,
          );
        } catch {
          // A missing/unreadable catalog image must not fail the whole search.
          // That candidate falls back to its CLIP score.
        }
      }

      const combinedSimilarity = queryHistogram
        ? candidate.similarity * CLIP_WEIGHT
          + (colorSimilarity ?? 0.5) * COLOR_WEIGHT
        : candidate.similarity;

      return {
        ...candidate,
        colorSimilarity,
        combinedSimilarity,
      };
    },
  );

  const productsById = new Map();

  for (const image of scoredImages) {
    const current = productsById.get(image.id);
    if (!current || image.combinedSimilarity > current.combinedSimilarity) {
      productsById.set(image.id, image);
    }
  }

  const rankedProducts = [...productsById.values()]
    .sort((first, second) => second.combinedSimilarity - first.combinedSimilarity);

  if (rankedProducts.length === 0) return [];

  const bestScore = rankedProducts[0].combinedSimilarity;

  return rankedProducts
    .filter((product) => product.combinedSimilarity >= bestScore - MAX_SCORE_GAP)
    .slice(0, MAX_RESULTS)
    .map(({ similarity, colorSimilarity, combinedSimilarity, imageUrl, ...product }) => product);
}

/**
 * Search active products with CLIP semantic similarity and a color-aware reranker.
 * queryImageBuffer is optional for backward-compatible isolated service tests;
 * the HTTP controller always supplies the validated uploaded image.
 *
 * @param {number[]} queryEmbedding - 512-dimensional CLIP embedding.
 * @param {number} deadlineAt - Overall request deadline.
 * @param {object} database - Prisma client or transaction-compatible test double.
 * @param {{ queryImageBuffer?: Buffer, extraEmbeddings?: number[][], minBestSimilarity?: number }} options
 *   extraEmbeddings: other views of the same photo; an image scores as its best view.
 *   minBestSimilarity: return nothing unless one image is at least this similar.
 * @returns {Promise<Array>} Up to three relevant products.
 */
export async function searchProductsByImage(
  queryEmbedding,
  deadlineAt,
  database = prisma,
  { queryImageBuffer, extraEmbeddings = [], minBestSimilarity = 0 } = {},
) {
  const embeddings = [queryEmbedding, ...extraEmbeddings];
  if (embeddings.some((embedding) => (
    !Array.isArray(embedding)
    || embedding.length !== EMBEDDING_DIMENSIONS
    || !embedding.every(Number.isFinite)
  ))) {
    throw new Error('Invalid query embedding.');
  }

  const remainingTime = deadlineAt - Date.now();
  const availableDbTime = remainingTime - DB_TIMEOUT_MARGIN;

  if (availableDbTime <= 1) {
    throw new Error('Visual Search deadline exceeded.');
  }

  // Color is a supplemental ranking signal. If Sharp cannot decode an otherwise
  // accepted upload, preserve the CLIP search path instead of failing the request.
  let queryHistogram = null;
  if (queryImageBuffer) {
    try {
      queryHistogram = await createColorHistogram(queryImageBuffer);
    } catch {
      queryHistogram = null;
    }
  }
  const transactionMaxWait = Math.max(
    1,
    Math.min(1000, Math.floor(availableDbTime / 4)),
  );
  const transactionTimeout = availableDbTime - transactionMaxWait;
  const similaritySql = Prisma.sql`GREATEST(${Prisma.join(
    embeddings.map((embedding) => Prisma.sql`1 - (pie.embedding <=> ${`[${embedding.join(',')}]`}::vector)`),
  )})`;

  const candidateImages = await database.$transaction(
    async (tx) => {
      await tx.$queryRaw`
        SELECT set_config(
          'statement_timeout',
          ${String(transactionTimeout)},
          true
        )
      `;

      const threshold = await getVisualSearchThreshold(tx);

      return tx.$queryRaw`
        SELECT
          p.id,
          p.product_code AS "productCode",
          p.name,
          p.price,
          pi.image_url AS "imageUrl",
          ${similaritySql} AS similarity
        FROM product_image_embeddings pie
        INNER JOIN product_images pi
          ON pi.id = pie.product_image_id
        INNER JOIN products p
          ON p.id = pi.product_id
        WHERE
          p.status = 'ACTIVE'
          AND pi.embedding_status = 'SUCCESS'
          AND pie.embedding IS NOT NULL
          AND pie.model_name = 'openai/clip-vit-base-patch32'
          AND ${similaritySql} >= ${threshold}
        ORDER BY similarity DESC
        LIMIT ${MAX_CANDIDATE_IMAGES};
      `;
    },
    {
      maxWait: transactionMaxWait,
      timeout: transactionTimeout,
    },
  );

  return rankCandidateImages(candidateImages, queryHistogram, minBestSimilarity);
}

/** Add the public product fields (picture, team, try-on) so results look like the rest of the shop. */
export async function addProductDetails(products, database = prisma) {
  if (products.length === 0) return products;
  const rows = await database.product.findMany({
    where: { id: { in: products.map(({ id }) => id) } },
    select: productSelect,
  });
  const detailsById = new Map(rows.map((row) => [row.id, sanitizeProduct(row)]));
  return products.map((product) => ({ ...detailsById.get(product.id), ...product }));
}
