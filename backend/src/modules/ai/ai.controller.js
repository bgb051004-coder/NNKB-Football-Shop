import { checkAIService } from './ai.service.js';
import { generateImageEmbedding } from '../../services/ai-embedding.service.js';
import { addProductDetails, searchProductsByImage } from './visual-search.service.js';
import { createSearchViews } from './visual-search-view.service.js';

const VISUAL_SEARCH_TIMEOUT = 30_000;
export const MIN_JERSEY_MARGIN = 0.05;
// Plain or distant shirts score below MIN_JERSEY_MARGIN. They are still searched, but only a
// close match counts: unrelated photos stay under 0.61 against the catalog, shirts reach 0.74.
export const MIN_POSSIBLE_JERSEY_MARGIN = -0.02;
export const CLOSE_MATCH_SIMILARITY = 0.7;

export function isLikelyFootballJersey(jerseyMargin) {
  return typeof jerseyMargin === 'number'
    && Number.isFinite(jerseyMargin)
    && jerseyMargin >= MIN_JERSEY_MARGIN;
}

/** Lowest similarity the best match must reach, or null when the photo is not a shirt. */
export function requiredSimilarity(jerseyMargin) {
  if (isLikelyFootballJersey(jerseyMargin)) return 0;
  return Number.isFinite(jerseyMargin) && jerseyMargin >= MIN_POSSIBLE_JERSEY_MARGIN ? CLOSE_MATCH_SIMILARITY : null;
}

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

export async function getAIHealth(req, res) {
  try {
    const data = await checkAIService();
    res.status(200).json({
      success: true,
      message: 'Backend connected to AI Service successfully!',
      aiService: data,
    });
  } catch {
    res.status(503).json({
      success: false,
      message: 'AI Service is unavailable.',
    });
  }
}

export async function visualSearch(req, res) {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Image file is required.' });
  }

  const abortController = new AbortController();
  const deadlineAt = Date.now() + VISUAL_SEARCH_TIMEOUT;
  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    abortController.abort();
  }, VISUAL_SEARCH_TIMEOUT);
  const abortOnDisconnect = () => {
    if (!res.writableEnded) abortController.abort();
  };

  req.once('aborted', abortOnDisconnect);
  res.once('close', abortOnDisconnect);

  try {
    const views = await createSearchViews(req.file.buffer, {
      mimeType: req.file.detectedMimeType,
      filename: `query.${req.file.detectedExtension}`,
    });
    const results = [];
    for (const { buffer, ...options } of views) {
      results.push(await generateImageEmbedding(buffer, { ...options, signal: abortController.signal }));
      if (abortController.signal.aborted) return;
    }

    // Reject photos without a shirt before querying PostgreSQL. The margin is
    // deliberately independent from catalog similarity and is not a probability.
    const minBestSimilarity = requiredSimilarity(Math.max(...results.map(({ jerseyMargin }) => jerseyMargin)));
    const [embedding, ...extraEmbeddings] = results.map((result) => result.embedding);
    const products = minBestSimilarity === null
      ? []
      : await addProductDetails(await searchProductsByImage(
        embedding,
        deadlineAt,
        undefined,
        { queryImageBuffer: req.file.buffer, extraEmbeddings, minBestSimilarity },
      ));

    if (abortController.signal.aborted) return;

    return res.status(200).json({
      success: true,
      message: products.length > 0
        ? 'Visual search completed successfully.'
        : 'No matching products found.',
      products,
    });
  } catch (error) {
    if (timedOut || Date.now() >= deadlineAt - 1_250) {
      if (!res.headersSent && !res.destroyed) {
        return res.status(504).json({
          success: false,
          message: 'Visual Search timed out. Please try again.',
        });
      }
      return;
    }
    if (abortController.signal.aborted) return;

    console.error('Visual Search request failed.', {
      ...getSafeErrorMetadata(error),
      status: Number.isInteger(error?.status) ? error.status : 500,
    });
    return res.status(500).json({
      success: false,
      message: 'Unable to complete visual search.',
    });
  } finally {
    clearTimeout(timeoutId);
    req.removeListener('aborted', abortOnDisconnect);
    res.removeListener('close', abortOnDisconnect);
  }
}
