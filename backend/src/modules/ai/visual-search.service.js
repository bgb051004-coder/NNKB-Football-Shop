
import prisma from '../../config/prisma.js';

import {
  getVisualSearchThreshold,
} from './ai.service.js';

const EMBEDDING_DIMENSIONS = 512;
const MAX_RESULTS = 10;
const DB_TIMEOUT_MARGIN = 1000;

/**
 * Search active products using cosine similarity.
 *
 * @param {number[]} queryEmbedding - 512-dimensional CLIP embedding.
 * @param {number} deadlineAt - Overall request deadline.
 * @returns {Promise<Array>} Matching products.
 */
export async function searchProductsByImage(
  queryEmbedding,
  deadlineAt,
  database = prisma
) {
  if (
    !Array.isArray(queryEmbedding) ||
    queryEmbedding.length !== EMBEDDING_DIMENSIONS ||
    !queryEmbedding.every(Number.isFinite)
  ) {
    throw new Error('Invalid query embedding.');
  }

  const remainingTime = deadlineAt - Date.now();
  const availableDbTime = remainingTime - DB_TIMEOUT_MARGIN;

  if (availableDbTime <= 1) {
    throw new Error('Visual Search deadline exceeded.');
  }

  const transactionMaxWait = Math.max(
    1,
    Math.min(1000, Math.floor(availableDbTime / 4))
  );

  const transactionTimeout = availableDbTime - transactionMaxWait;
  const vectorString = `[${queryEmbedding.join(',')}]`;

  const products = await database.$transaction(
    async (tx) => {
      // Bound the configuration lookup and vector query by the same deadline.
      await tx.$queryRaw`
        SELECT set_config(
          'statement_timeout',
          ${String(transactionTimeout)},
          true
        )
      `;

      const threshold = await getVisualSearchThreshold(tx);

      return tx.$queryRaw`
        WITH matched_images AS (
          SELECT
            p.id AS product_id,
            1 - (pie.embedding <=> ${vectorString}::vector) AS similarity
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
            AND 1 - (pie.embedding <=> ${vectorString}::vector) >= ${threshold}
        ),
        ranked_products AS (
          SELECT
            product_id,
            MAX(similarity) AS similarity
          FROM matched_images
          GROUP BY product_id
        )
        SELECT
          p.id,
          p.product_code AS "productCode",
          p.name,
          p.price,
          rp.similarity
        FROM ranked_products rp
        INNER JOIN products p
          ON p.id = rp.product_id
        WHERE p.status = 'ACTIVE'
        ORDER BY rp.similarity DESC
        LIMIT ${MAX_RESULTS};
      `;
    },
    {
      maxWait: transactionMaxWait,
      timeout: transactionTimeout,
    }
  );

  return products.map(({ similarity, ...product }) => product);
}
