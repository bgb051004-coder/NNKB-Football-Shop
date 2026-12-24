import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { startHttpE2E } from './support/http-e2e.js';

const e2e = await startHttpE2E('wishlist');
after(() => e2e.close());
const path = '/api/v1/customers/me/wishlist';

test('wishlist is private to each Customer, idempotent and rejects inactive products', async () => {
  const customer = await e2e.createAccount();
  const session = await e2e.createSession(customer.id);
  const otherSession = await e2e.createSession((await e2e.createAccount()).id);
  const adminSession = await e2e.createSession((await e2e.createAccount('ADMIN')).id);
  const catalog = await e2e.createCatalog('Wishlist');
  const product = await e2e.createProduct({ ...catalog, name: `Wish ${e2e.suffix}` });
  const second = await e2e.createProduct({ ...catalog, name: `Wish second ${e2e.suffix}` });
  const inactive = await e2e.createProduct({ ...catalog, name: `Wish off ${e2e.suffix}`, status: 'INACTIVE' });
  const add = (productId, options) => e2e.request(session, path, { method: 'POST', body: { productId }, ...options });
  const list = async (currentSession) => (await e2e.request(currentSession, path)).body.data;

  assert.equal((await e2e.request(null, path)).status, 401);
  assert.equal((await e2e.request(adminSession, path)).status, 403);
  assert.equal((await add(product.id, { csrf: false })).status, 403);

  assert.equal((await add(product.id)).status, 201);
  assert.equal((await add(product.id)).status, 200);
  const concurrent = await Promise.all([add(second.id), add(second.id), add(second.id)]);
  assert.deepEqual(concurrent.map((result) => result.status).sort(), [200, 200, 201]);

  const rejected = await add(inactive.id);
  assert.equal(rejected.status, 422);
  assert.equal(rejected.body.error.code, 'PRODUCT_INACTIVE');
  assert.equal((await add('00000000-0000-4000-8000-000000000000')).status, 404);
  assert.equal((await add('not-a-uuid')).status, 422);

  let wishlist = await list(session);
  assert.equal(wishlist.pagination.totalItems, 2);
  assert.deepEqual(wishlist.items.map((item) => item.productId), [second.id, product.id]);
  assert.equal(wishlist.items[1].product.name, product.name);
  assert.equal(wishlist.items[1].isAvailable, true);
  assert.equal((await list(otherSession)).pagination.totalItems, 0);

  await e2e.prisma.product.update({ where: { id: product.id }, data: { status: 'INACTIVE' } });
  wishlist = await list(session);
  assert.equal(wishlist.items[1].isAvailable, false);

  const remove = (currentSession, options) => e2e.request(currentSession, `${path}/${product.id}`, { method: 'DELETE', ...options });
  assert.equal((await remove(session, { csrf: false })).status, 403);
  assert.equal((await remove(otherSession)).status, 204);
  assert.equal((await list(session)).pagination.totalItems, 2);
  assert.equal((await remove(session)).status, 204);
  assert.equal((await remove(session)).status, 204);
  assert.equal((await list(session)).pagination.totalItems, 1);

  await e2e.prisma.product.delete({ where: { id: second.id } });
  assert.equal(await e2e.prisma.wishlist.count({ where: { accountId: customer.id } }), 0);
});
