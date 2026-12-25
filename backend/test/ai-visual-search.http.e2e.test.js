import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import test, { after } from 'node:test';
import sharp from 'sharp';
import { loadDevelopmentEnvironment } from '../src/config/development-environment.js';

loadDevelopmentEnvironment();

const [
  { default: app },
  { default: prisma },
  { closeSessionPool, querySessionStore },
  { visualSearchRateLimit },
] = await Promise.all([
  import('../src/app.js'),
  import('../src/config/prisma.js'),
  import('../src/config/session.js'),
  import('../src/middlewares/visual-search-rate-limit.middleware.js'),
]);

const suffix = randomUUID();
const origin = process.env.FRONTEND_URL || 'http://localhost:5173';
const internalKey = process.env.AI_SERVICE_INTERNAL_KEY;
const ids = { sessions: [] };
const thresholdConfigKey = 'AI_VISUAL_SEARCH_SIMILARITY_THRESHOLD';
const queryVector = Array.from({ length: 512 }, (_, index) => index === 0 ? 1 : 0);
const pngBuffer = await sharp({
  create: {
    width: 32,
    height: 32,
    channels: 3,
    background: { r: 220, g: 25, b: 35 },
  },
}).png().toBuffer();

let backendServer;
let aiServer;
let baseUrl;
let aiMode = 'success';
let aiJerseyMargin = 0.1;
let aiRequestCount = 0;

async function createSession(accountId) {
  const sid = randomUUID();
  const csrfToken = randomUUID();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  const sessionData = {
    cookie: {
      originalMaxAge: 60 * 60 * 1000,
      expires: expiresAt.toISOString(),
      secure: false,
      httpOnly: true,
      path: '/',
      sameSite: 'lax',
    },
    accountId,
    csrfToken,
  };

  await querySessionStore(
    'INSERT INTO public.user_sessions (sid, sess, expire) VALUES ($1, $2::json, $3)',
    [sid, JSON.stringify(sessionData), expiresAt],
  );
  ids.sessions.push(sid);

  const signature = createHmac('sha256', process.env.SESSION_SECRET)
    .update(sid)
    .digest('base64')
    .replace(/=+$/, '');

  return {
    cookie: 'nnkb.sid=' + encodeURIComponent('s:' + sid + '.' + signature),
  };
}

async function sendImage(session, {
  includeImage = true,
  validImage = true,
} = {}) {
  const form = new FormData();

  if (includeImage) {
    const bytes = validImage ? pngBuffer : Buffer.from('not-an-image');
    form.append(
      'image',
      new Blob([new Uint8Array(bytes)], { type: 'image/png' }),
      'visual-search.png',
    );
  }

  const headers = { Origin: origin };
  if (session) headers.Cookie = session.cookie;

  const response = await fetch(baseUrl + '/api/v1/ai/visual-search', {
    method: 'POST',
    headers,
    body: form,
  });
  const raw = await response.text();

  return {
    response,
    data: raw ? JSON.parse(raw) : null,
  };
}

test('AI Visual Search HTTP E2E: Guest and Customer upload, embedding, vector match and error handling', async () => {
  assert.ok(internalKey, 'AI_SERVICE_INTERNAL_KEY must be configured in Development environment.');

  let thresholdConfig = await prisma.systemConfiguration.findUnique({
    where: { configKey: thresholdConfigKey },
    select: { id: true, configValue: true },
  });

  // The local Development DB may not have the operational threshold seeded.
  // Create a test-only value when absent, and remove only the row owned by this test.
  if (!thresholdConfig) {
    thresholdConfig = await prisma.systemConfiguration.create({
      data: {
        configKey: thresholdConfigKey,
        configValue: 0.5,
        description: 'Temporary AI Visual Search HTTP E2E fixture.',
      },
      select: { id: true, configValue: true },
    });
    ids.thresholdConfig = thresholdConfig.id;
  }

  assert.equal(
    typeof thresholdConfig.configValue,
    'number',
    'AI Visual Search similarity threshold must be numeric.',
  );
  assert.ok(
    thresholdConfig.configValue >= 0 && thresholdConfig.configValue <= 1,
    'AI Visual Search threshold must be between 0 and 1.',
  );

  const category = await prisma.category.create({
    data: {
      name: 'AI E2E Category ' + suffix,
      normalizedName: 'ai-e2e-category-' + suffix,
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.category = category.id;

  const team = await prisma.team.create({
    data: {
      name: 'AI E2E Team ' + suffix,
      normalizedName: 'ai-e2e-team-' + suffix,
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.team = team.id;

  const product = await prisma.product.create({
    data: {
      name: 'AI Visual Search Match ' + suffix,
      categoryId: category.id,
      teamId: team.id,
      shirtType: 'HOME',
      price: 125000,
      status: 'ACTIVE',
    },
    select: { id: true, productCode: true, name: true, price: true },
  });
  ids.product = product.id;

  const productImage = await prisma.productImage.create({
    data: {
      productId: product.id,
      imageUrl: '/uploads/products/ai-e2e-' + suffix + '.png',
      isPrimary: true,
      embeddingStatus: 'SUCCESS',
    },
    select: { id: true },
  });

  const vectorString = '[' + queryVector.join(',') + ']';
  await prisma.$executeRawUnsafe(
    'INSERT INTO product_image_embeddings (id, product_image_id, embedding, model_name, updated_at) VALUES ($1::uuid, $2::uuid, $3::vector, $4, NOW())',
    randomUUID(),
    productImage.id,
    vectorString,
    'openai/clip-vit-base-patch32',
  );

  const customer = await prisma.account.create({
    data: {
      fullName: 'AI Visual Search Customer',
      email: 'ai-visual-search-' + suffix + '@example.test',
      passwordHash: 'unused',
      role: 'CUSTOMER',
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  ids.customer = customer.id;
  const customerSession = await createSession(customer.id);

  aiServer = createServer((req, res) => {
    req.resume();
    req.on('end', () => {
      aiRequestCount += 1;
      assert.equal(req.method, 'POST');
      assert.equal(req.url, '/internal/v1/embeddings/image');
      assert.equal(req.headers['x-internal-service-key'], internalKey);

      if (aiMode === 'http-error') {
        res.writeHead(503, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ detail: 'AI service unavailable' }));
        return;
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        embedding: queryVector,
        modelName: 'openai/clip-vit-base-patch32',
        dimensions: 512,
        jerseyMargin: aiJerseyMargin,
      }));
    });
  });
  await new Promise((resolve, reject) => {
    aiServer.once('listening', resolve);
    aiServer.once('error', reject);
    aiServer.listen(0, '127.0.0.1');
  });
  process.env.AI_SERVICE_URL = 'http://127.0.0.1:' + aiServer.address().port;

  backendServer = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    backendServer.once('listening', resolve);
    backendServer.once('error', reject);
  });
  baseUrl = 'http://127.0.0.1:' + backendServer.address().port;

  // Guest request traverses multipart validation, AI embedding and pgvector search.
  let result = await sendImage(null);
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.success, true);
  assert.equal(result.data.products.length, 1);
  assert.equal(result.data.products[0].id, product.id);
  assert.equal(result.data.products[0].productCode, product.productCode);
  assert.equal(result.data.products[0].name, product.name);
  assert.equal(result.data.products[0].price, product.price);

  // An authenticated Customer uses the same public endpoint and receives their own session context.
  result = await sendImage(customerSession);
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.products[0].id, product.id);

  // A non-jersey classification is rejected before PostgreSQL catalog retrieval.
  aiJerseyMargin = -0.05;
  result = await sendImage(null);
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.deepEqual(result.data.products, []);

  // A plain or distant shirt has a low margin but is still found when a product is a close match.
  aiJerseyMargin = 0.01;
  result = await sendImage(null);
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.products[0].id, product.id);
  assert.equal(result.data.products[0].primaryImage.imageUrl, '/uploads/products/ai-e2e-' + suffix + '.png');
  aiJerseyMargin = 0.1;

  // An upstream AI error is translated into the documented generic backend failure.
  aiMode = 'http-error';
  result = await sendImage(null);
  assert.equal(result.response.status, 500, JSON.stringify(result.data));
  assert.equal(result.data.success, false);

  // AI Service failure must not take down ordinary shopping APIs.
  const ordinaryProductsResponse = await fetch(
    baseUrl + '/api/v1/products?page=1&limit=10',
    { headers: { Origin: origin } },
  );
  assert.equal(
    ordinaryProductsResponse.status,
    200,
    'Public Product API must remain available when AI Service fails.',
  );

  // Reset only this test server's IP quota so validation assertions reach the
  // upload/validation middleware instead of being masked by the five-request limit.
  // Production rate-limit settings and the independent Customer quota are unchanged.
  visualSearchRateLimit.resetKey('127.0.0.1');

  // Invalid image bytes and a missing file are rejected before contacting AI Service.
  const requestsBeforeValidation = aiRequestCount;
  aiMode = 'success';
  result = await sendImage(null, { validImage: false });
  assert.equal(result.response.status, 400, JSON.stringify(result.data));
  assert.equal(aiRequestCount, requestsBeforeValidation);

  result = await sendImage(null, { includeImage: false });
  assert.equal(result.response.status, 400, JSON.stringify(result.data));
  assert.equal(aiRequestCount, requestsBeforeValidation);

  // Two views per photo for four searches, and one call for the failed search.
  assert.equal(aiRequestCount, 9);
});

after(async () => {
  try {
    if (backendServer) {
      await new Promise((resolve) => {
        backendServer.close(resolve);
        backendServer.closeAllConnections?.();
      });
    }
    if (aiServer) {
      await new Promise((resolve) => {
        aiServer.close(resolve);
        aiServer.closeAllConnections?.();
      });
    }

    if (ids.sessions.length) {
      await querySessionStore(
        'DELETE FROM public.user_sessions WHERE sid = ANY($1::text[])',
        [ids.sessions],
      );
    }
    if (ids.customer) {
      await prisma.account.deleteMany({ where: { id: ids.customer } });
    }
    if (ids.thresholdConfig) {
      await prisma.systemConfiguration.deleteMany({ where: { id: ids.thresholdConfig } });
    }
    if (ids.product) {
      await prisma.product.deleteMany({ where: { id: ids.product } });
    }
    if (ids.category) {
      await prisma.category.deleteMany({ where: { id: ids.category } });
    }
    if (ids.team) {
      await prisma.team.deleteMany({ where: { id: ids.team } });
    }
  } finally {
    await closeSessionPool();
    await prisma.$disconnect();
  }
});
