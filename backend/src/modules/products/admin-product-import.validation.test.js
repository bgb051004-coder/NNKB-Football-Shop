import assert from 'node:assert/strict';
import test from 'node:test';

import {
  adminProductExportQuerySchema,
  adminProductImportRecordSchema,
} from './admin-product-import.validation.js';
import {
  buildProductExportRecords,
  parseProductImportFile,
} from './product-data-format.js';
import { createProductWorkbook } from '../audit-logs/xlsx-stream.js';

const categoryId = 'c71b1d83-60f2-4c0f-a0de-46e7a1a1d1b3';
const teamId = '1968cb03-885f-4811-b508-fc93d2dc9e72';
const productRecord = {
  productCode: 'SP-000001',
  name: 'Home Shirt',
  description: '2026 home shirt',
  categoryId,
  categoryName: 'Club',
  teamId,
  teamName: 'Team',
  seasonId: null,
  seasonName: null,
  shirtType: 'HOME',
  price: 250000,
  unit: 'Bộ',
  status: 'ACTIVE',
  variants: [{ size: 'M', stockQuantity: 18, status: 'ACTIVE' }],
};

async function streamToBuffer(stream) {
  const chunks = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks);
}

test('import record validation accepts export fields but only requires valid product metadata', () => {
  assert.equal(adminProductImportRecordSchema.safeParse(productRecord).success, true);
  for (const invalid of [
    { ...productRecord, name: ' ' },
    { ...productRecord, categoryId: 'bad-id' },
    { ...productRecord, price: '250000' },
    { ...productRecord, variants: [] },
    { ...productRecord, variants: [{ size: 'M' }, { size: 'm' }] },
    { ...productRecord, productCode: 'X'.repeat(21) },
    { ...productRecord, adminId: categoryId },
  ]) {
    assert.equal(adminProductImportRecordSchema.safeParse(invalid).success, false);
  }
});

test('export query accepts supported filters and formats only', () => {
  assert.equal(adminProductExportQuerySchema.safeParse({ format: 'xlsx' }).success, true);
  assert.equal(adminProductExportQuerySchema.safeParse({ format: 'json', status: 'ACTIVE' }).success, true);
  assert.equal(adminProductExportQuerySchema.safeParse({ format: 'csv' }).success, false);
  assert.equal(adminProductExportQuerySchema.safeParse({ format: 'xml', page: 2 }).success, false);
});

test('JSON product export can be imported again without restoring stock or ProductCode', () => {
  const records = buildProductExportRecords([{
    ...productRecord,
    category: { name: productRecord.categoryName },
    team: { name: productRecord.teamName },
    season: null,
  }]);
  const file = {
    originalname: 'products.json',
    buffer: Buffer.from(JSON.stringify({ products: records })),
  };
  const parsed = parseProductImportFile(file);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].name, 'Home Shirt');
  assert.equal(parsed[0].productCode, 'SP-000001');
  assert.equal(adminProductImportRecordSchema.safeParse(parsed[0]).success, true);
});

test('XML product export shape parses nested variant sizes and blocks DTD declarations', () => {
  const xml = `<?xml version="1.0"?><products><product>
    <productCode>SP-000001</productCode><name>Home &amp; Away</name>
    <description>Shirt</description><categoryId>${categoryId}</categoryId>
    <teamId>${teamId}</teamId><seasonId></seasonId><shirtType>HOME</shirtType>
    <price>250000</price><variants><variant><size>M</size><stockQuantity>20</stockQuantity></variant></variants>
  </product></products>`;
  const parsed = parseProductImportFile({ originalname: 'products.xml', buffer: Buffer.from(xml) });
  assert.equal(parsed[0].name, 'Home & Away');
  assert.deepEqual(parsed[0].variants, [{ size: 'M', stockQuantity: 0 }]);
  assert.equal(adminProductImportRecordSchema.safeParse(parsed[0]).success, true);
  assert.throws(() => parseProductImportFile({
    originalname: 'evil.xml',
    buffer: Buffer.from('<!DOCTYPE products [<!ENTITY x SYSTEM "file:///etc/passwd">]><products/>'),
  }), /DTD and entity/);
});

test('XLSX product export is readable by the import parser', async () => {
  const records = buildProductExportRecords([{
    ...productRecord,
    category: { name: productRecord.categoryName },
    team: { name: productRecord.teamName },
    season: null,
  }]);
  const buffer = await streamToBuffer(createProductWorkbook(records));
  assert.equal(buffer.readUInt32LE(0), 0x04034b50);
  const parsed = parseProductImportFile({ originalname: 'products.xlsx', buffer });
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].name, 'Home Shirt');
  assert.equal(parsed[0].price, 250000);
  assert.equal(parsed[0].unit, 'Bộ');
  assert.deepEqual(parsed[0].variants, [{ size: 'M', stockQuantity: 0 }]);
  assert.equal(adminProductImportRecordSchema.safeParse(parsed[0]).success, true);
});

test('XML product export keeps uppercase letters, digits and unit when imported again', async () => {
  process.env.DATABASE_URL ??= 'postgresql://unused@localhost:5433/unused';
  const { productsToXml } = await import('./admin-product-import.controller.js');
  const xml = productsToXml([{ ...productRecord, name: 'Áo Manchester City 2026 \\ \u0001' }]);
  const [parsed] = parseProductImportFile({ originalname: 'products.xml', buffer: Buffer.from(xml) });
  assert.equal(parsed.name, 'Áo Manchester City 2026 \\');
  assert.equal(parsed.price, 250000);
  assert.equal(parsed.unit, 'Bộ');
  assert.equal(parsed.categoryId, categoryId);
  assert.equal(adminProductImportRecordSchema.safeParse(parsed).success, true);
});
