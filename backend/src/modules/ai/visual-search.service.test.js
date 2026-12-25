import assert from 'node:assert/strict';
import test from 'node:test';
import { searchProductsByImage } from './visual-search.service.js';

function createDatabaseStub({ products = [] } = {}) {
  const statements = [];
  let thresholdRead = false;
  let transactionOptions;

  const database = {
    async $transaction(callback, options) {
      transactionOptions = options;
      const tx = {
        async $queryRaw(strings) {
          statements.push(strings.join(' ').replace(/\\s+/g, ' ').trim());
          return statements.length === 1 ? [] : products;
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
    },
  };

  return {
    database,
    statements,
    get thresholdRead() { return thresholdRead; },
    get transactionOptions() { return transactionOptions; },
  };
}

test('visual search reads its threshold inside the deadline-bounded transaction', async () => {
  const expectedProducts = [{
    id: 'product-1',
    productCode: 'SP-000001',
    name: 'Test shirt',
    price: 100000,
    similarity: 0.8,
  }];
  const stub = createDatabaseStub({ products: expectedProducts });

  const products = await searchProductsByImage(
    Array.from({ length: 512 }, () => 0.1),
    Date.now() + 5000,
    stub.database
  );

  assert.equal(stub.thresholdRead, true);
  assert.equal(stub.statements.length, 2);
  assert.match(stub.statements[0], /statement_timeout/);
  assert.ok(stub.transactionOptions.maxWait > 0);
  assert.ok(stub.transactionOptions.timeout > 0);
  assert.ok(stub.transactionOptions.maxWait + stub.transactionOptions.timeout < 5000);
  assert.deepEqual(products, [{
    id: 'product-1',
    productCode: 'SP-000001',
    name: 'Test shirt',
    price: 100000,
  }]);
});

test('visual search stops before opening a transaction when the DB deadline has elapsed', async () => {
  let transactionStarted = false;
  const database = {
    async $transaction() {
      transactionStarted = true;
      return [];
    },
  };

  await assert.rejects(
    searchProductsByImage(
      Array.from({ length: 512 }, () => 0.1),
      Date.now() + 500,
      database
    ),
    /Visual Search deadline exceeded/
  );
  assert.equal(transactionStarted, false);
});

test('visual search returns nothing when a close match is required and none is close', async () => {
  const product = { id: 'product-1', productCode: 'SP-000001', name: 'Test shirt', price: 100000 };
  const embedding = Array.from({ length: 512 }, () => 0.1);
  const search = (similarity) => searchProductsByImage(
    embedding,
    Date.now() + 5000,
    createDatabaseStub({ products: [{ ...product, similarity }] }).database,
    { extraEmbeddings: [embedding], minBestSimilarity: 0.7 }
  );
  assert.deepEqual(await search(0.6), []);
  assert.deepEqual(await search(0.75), [product]);
});
