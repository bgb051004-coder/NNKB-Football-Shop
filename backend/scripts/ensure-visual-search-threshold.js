import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { loadDevelopmentEnvironment } from '../src/config/development-environment.js';

const DATABASE_IDENTITY = 'localhost:5433/nnkb_football_shop_dev';
const CONFIG_KEY = 'AI_VISUAL_SEARCH_SIMILARITY_THRESHOLD';
const AGREED_THRESHOLD = 0.25;

async function main() {
  const identity = loadDevelopmentEnvironment();
  if (identity !== DATABASE_IDENTITY) {
    throw new Error('Refusing to modify a database other than the approved Development DB.');
  }

  const prompt = createInterface({ input: stdin, output: stdout });
  let confirmation;
  try {
    confirmation = await prompt.question(
      `Type the exact Development DB identity (${DATABASE_IDENTITY}) to continue: `
    );
  } finally {
    prompt.close();
  }

  if (confirmation !== DATABASE_IDENTITY) {
    throw new Error('Configuration was not changed: database confirmation did not match.');
  }

  const prisma = (await import('../src/config/prisma.js')).default;
  try {
    const existing = await prisma.systemConfiguration.findUnique({
      where: { configKey: CONFIG_KEY },
      select: { configValue: true, description: true },
    });

    if (existing) {
      console.log(`Existing ${CONFIG_KEY} preserved:`, existing.configValue);
      return;
    }

    await prisma.systemConfiguration.create({
      data: {
        configKey: CONFIG_KEY,
        configValue: AGREED_THRESHOLD,
        description: 'Minimum cosine similarity threshold for AI visual search.',
      },
    });

    console.log(`Created ${CONFIG_KEY}:`, AGREED_THRESHOLD);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
