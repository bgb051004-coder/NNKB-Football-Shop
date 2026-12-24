import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { startHttpE2E } from './support/http-e2e.js';

const e2e = await startHttpE2E('public-product');
after(() => e2e.close());
const key = e2e.suffix.slice(0, 8);

test('product suggestions ignore diacritics, hide inactive products and put prefix matches first', async () => {
  const catalog = await e2e.createCatalog('Suggest');
  const inner = await e2e.createProduct({ ...catalog, name: `Áo Đội ${key} Việt`, price: 200000 });
  const prefix = await e2e.createProduct({ ...catalog, name: `Đội ${key} Việt` });
  await e2e.createProduct({ ...catalog, name: `Đội ${key} Việt ẩn`, status: 'INACTIVE' });
  await e2e.prisma.productImage.create({
    data: { productId: inner.id, imageUrl: '/uploads/products/test.png', isPrimary: true, embeddingStatus: 'PENDING' },
  });
  const suggest = (params) => e2e.request(null, `/api/v1/products/suggest?${new URLSearchParams(params)}`);

  const result = await suggest({ q: `doi ${key} viet` });
  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.deepEqual(result.body.data.items, [
    { id: prefix.id, name: prefix.name, minPrice: 120000, imageUrl: null },
    { id: inner.id, name: inner.name, minPrice: 200000, imageUrl: '/uploads/products/test.png' },
  ]);

  assert.equal((await suggest({ q: `doi ${key}`, limit: '1' })).body.data.items.length, 1);
  assert.deepEqual((await suggest({ q: `%${key}` })).body.data.items, []);
  assert.equal((await suggest({ q: 'a' })).status, 400);
  assert.equal((await suggest({ q: 'ao', limit: '9' })).status, 400);
});

test('related products rank items bought together, then fill with the same team or season', async () => {
  const customer = await e2e.createAccount();
  const catalog = await e2e.createCatalog('Related');
  const other = await e2e.createCatalog('Other');
  const season = await e2e.createSeason('Related');
  const make = (name, data) => e2e.createProduct({ ...other, name: `${name} ${key}`, ...data });

  const base = await make('Base', { ...catalog, seasonId: season.id });
  const often = await make('Often');
  const once = await make('Once');
  const cancelled = await make('Cancelled');
  const inactive = await make('Inactive', { status: 'INACTIVE' });
  const sameTeam = await make('Same team', catalog);
  const sameSeason = await make('Same season', { seasonId: season.id });
  const soldOut = await make('Sold out', { ...catalog, stock: 0 });

  await e2e.createOrder(customer.id, [base, often, once, inactive]);
  await e2e.createOrder(customer.id, [base, often], { status: 'DELIVERED' });
  await e2e.createOrder(customer.id, [base, cancelled], { status: 'CANCELLED' });
  await e2e.createOrder(customer.id, [base, cancelled], { status: 'REJECTED' });

  const result = await e2e.request(null, `/api/v1/products/${base.id}/related`);
  assert.equal(result.status, 200, JSON.stringify(result.body));
  const items = result.body.data.items;
  assert.deepEqual(items.map((item) => item.id), [often.id, once.id, sameTeam.id, sameSeason.id]);
  assert.ok(!items.some((item) => item.id === soldOut.id));
  assert.equal(items[0].price, 120000);
  assert.equal('status' in items[0], false);

  const lonely = await make('Lonely', await e2e.createCatalog('Lonely'));
  assert.deepEqual((await e2e.request(null, `/api/v1/products/${lonely.id}/related`)).body.data.items, []);
  assert.equal((await e2e.request(null, `/api/v1/products/${inactive.id}/related`)).status, 404);
  assert.equal((await e2e.request(null, '/api/v1/products/not-a-uuid/related')).status, 400);
});
