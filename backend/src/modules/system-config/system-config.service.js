
import prisma from '../../config/prisma.js';

const VISUAL_SEARCH_THRESHOLD_KEY =
  'AI_VISUAL_SEARCH_SIMILARITY_THRESHOLD';

/**
 * Get the configured similarity threshold for AI Visual Search.
 * A transaction client can be supplied so the read shares the caller's deadline.
 */
export async function getVisualSearchSimilarityThreshold(client = prisma) {
  const configuration = await client.systemConfiguration.findUnique({
    where: {
      configKey: VISUAL_SEARCH_THRESHOLD_KEY,
    },
    select: {
      configValue: true,
    },
  });

  if (!configuration) {
    throw new Error(
      `Missing system configuration: ${VISUAL_SEARCH_THRESHOLD_KEY}`
    );
  }

  const threshold = configuration.configValue;

  if (
    typeof threshold !== 'number' ||
    !Number.isFinite(threshold) ||
    threshold < 0 ||
    threshold > 1
  ) {
    throw new Error(
      `Invalid value for ${VISUAL_SEARCH_THRESHOLD_KEY}. Expected a number between 0 and 1.`
    );
  }

  return threshold;
}
