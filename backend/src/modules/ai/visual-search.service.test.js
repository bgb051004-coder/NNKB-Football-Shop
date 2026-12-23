import assert from 'node:assert/strict';
import test from 'node:test';
import prisma from '../../config/prisma.js';
import { searchProductsByImage } from './visual-search.service.js';

test('visual search reads its threshold inside the deadline-bounded transaction', async (t) => {
  const expectedProducts = [{ id: 'product-1', productCode: 'SP-000001', name: 'Test shirt', price: 100000, similarity: 0.8 }];
  const statements = [];
  let thresholdRead = false;
  let transactionOptions;

  t.mock.method(prisma, '$transaction', async (callback, options) => {
    transactionOptions = options;
    const tx = {
      async $queryRaw(strings) {
        statements.push(strings.join(' ').replace(/\\s+/g, ' ').trim());
        return statements.length === 1 ? [] : expectedProducts;
      },
      systemConfiguration: {
        async findUnique(args) {
          thresholdRead = true;
          assert.deepEqual(args, {
            where: { configKey: 'AI_VISUAL_SEARCH_SIMILARITY_THRESHOLD' },
            select: { configValue: true },
          });
          return { configValue: 0.42 };
        },
      },
    };
    return callback(tx);
  });

  const products = await searchProductsByImage(
    Array.from({ length: 512 }, () => 0.1),
    Date.now() + 5000
  );

  assert.equal(thresholdRead, true);
  assert.equal(statements.length, 2);
  assert.match(statements[0], /statement_timeout/);
  assert.ok(transactionOptions.maxWait > 0);
  assert.ok(transactionOptions.timeout > 0);
  assert.ok(transactionOptions.maxWait + transactionOptions.timeout < 5000);
  assert.deepEqual(products, [{ id: 'product-1', productCode: 'SP-000001', name: 'Test shirt', price: 100000 }]);
});

test('visual search stops before opening a transaction when the DB deadline has elapsed', async (t) => {
  let transactionStarted = false;
  t.mock.method(prisma, '$transaction', async () => {
    transactionStarted = true;
    return [];
  });

  await assert.rejects(
    searchProductsByImage(Array.from({ length: 512 }, () => 0.1), Date.now() + 500),
    /Visual Search deadline exceeded/
  );
  assert.equal(transactionStarted, false);
});
