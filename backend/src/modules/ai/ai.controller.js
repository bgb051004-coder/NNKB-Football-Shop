import { checkAIService } from './ai.service.js';
import { generateImageEmbedding } from '../../services/ai-embedding.service.js';
import { searchProductsByImage } from './visual-search.service.js';

const VISUAL_SEARCH_TIMEOUT = 30_000;
export const MIN_JERSEY_MARGIN = 0.05;

export function isLikelyFootballJersey(jerseyMargin) {
  return typeof jerseyMargin === 'number'
    && Number.isFinite(jerseyMargin)
    && jerseyMargin >= MIN_JERSEY_MARGIN;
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
    const embedding = await generateImageEmbedding(req.file.buffer, {
      mimeType: req.file.detectedMimeType,
      filename: `query.${req.file.detectedExtension}`,
      signal: abortController.signal,
    });

    if (abortController.signal.aborted) return;

    // Reject non-jersey images before querying PostgreSQL. The threshold is
    // deliberately independent from catalog similarity and is not a probability.
    const products = isLikelyFootballJersey(embedding.jerseyMargin)
      ? await searchProductsByImage(
        embedding.embedding,
        deadlineAt,
        undefined,
        { queryImageBuffer: req.file.buffer },
      )
      : [];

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
