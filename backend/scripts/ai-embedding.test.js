
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { generateImageEmbedding } from '../src/services/ai-embedding.service.js';
import { loadDevelopmentEnvironment } from '../src/config/development-environment.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  loadDevelopmentEnvironment();
  const imagePath = path.join(__dirname, 'fixtures', 'test-shirt.jpg');
  const imageBuffer = await readFile(imagePath);

  const result = await generateImageEmbedding(imageBuffer, {
    filename: 'test-shirt.jpg',
    mimeType: 'image/jpeg',
  });

  assert.equal(result.modelName, 'openai/clip-vit-base-patch32');
  assert.equal(result.dimensions, 512);
  assert.equal(result.embedding.length, 512);
  assert.ok(result.embedding.every(Number.isFinite));

  console.log('PASS: Backend connected to AI Service');
  console.log('PASS: Correct CLIP model');
  console.log('PASS: Embedding contains 512 finite values');
}

main().catch((error) => {
  console.error('FAIL:', error.message);
  process.exitCode = 1;
});
