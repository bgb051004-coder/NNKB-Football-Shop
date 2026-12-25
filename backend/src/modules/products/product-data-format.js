import { inflateRawSync } from 'node:zlib';

const MAX_ROWS = 5000;
const MAX_XML_BYTES = 10 * 1024 * 1024;

function decodeXml(value) {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&#(\\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)));
}

function extractTag(xml, tag) {
  const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = xml.match(new RegExp(`<${escaped}\\b[^>]*>([\\s\\S]*?)</${escaped}>`, 'i'));
  return match ? decodeXml(match[1].replace(/<[^>]+>/g, '').trim()) : '';
}

function parseXmlProducts(buffer) {
  if (buffer.length > MAX_XML_BYTES) throw new Error('Import file exceeds the 10 MB limit.');
  const xml = buffer.toString('utf8');
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('XML DTD and entity declarations are not allowed.');
  const productMatches = [...xml.matchAll(/<product\b[^>]*>([\s\S]*?)<\/product>/gi)];
  if (productMatches.length === 0) throw new Error('XML must contain at least one <product> record.');
  if (productMatches.length > MAX_ROWS) throw new Error(`Import supports at most ${MAX_ROWS} records.`);
  return productMatches.map((match) => {
    const body = match[1];
    const variantsBlock = body.match(/<variants\b[^>]*>([\s\S]*?)<\/variants>/i)?.[1] ?? '';
    const variants = [...variantsBlock.matchAll(/<variant\b[^>]*>([\s\S]*?)<\/variant>/gi)]
      .map((variant) => ({
        size: extractTag(variant[1], 'size'),
        stockQuantity: 0,
      }));
    return {
      name: extractTag(body, 'name'),
      description: extractTag(body, 'description') || null,
      categoryId: extractTag(body, 'categoryId'),
      teamId: extractTag(body, 'teamId'),
      seasonId: extractTag(body, 'seasonId') || null,
      shirtType: extractTag(body, 'shirtType').toUpperCase(),
      price: extractTag(body, 'price').trim() === '' ? Number.NaN : Number(extractTag(body, 'price')),
      unit: extractTag(body, 'unit') || undefined,
      variants,
    };
  });
}

function readZipEntries(buffer) {
  let eocd = -1;
  const min = Math.max(0, buffer.length - 65557);
  for (let offset = buffer.length - 22; offset >= min; offset -= 1) {
    if (buffer.readUInt32LE(offset) === 0x06054b50) { eocd = offset; break; }
  }
  if (eocd < 0) throw new Error('Invalid XLSX ZIP container.');
  const count = buffer.readUInt16LE(eocd + 10);
  if (count > 1000) throw new Error('XLSX contains too many ZIP entries.');
  let cursor = buffer.readUInt32LE(eocd + 16);
  const entries = new Map();
  let totalUncompressedBytes = 0;
  const requiredEntries = new Set([
    'xl/worksheets/sheet1.xml',
    'xl/sharedStrings.xml',
  ]);
  for (let index = 0; index < count; index += 1) {
    if (buffer.readUInt32LE(cursor) !== 0x02014b50) throw new Error('Invalid XLSX directory.');
    const method = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const nameLength = buffer.readUInt16LE(cursor + 28);
    const extraLength = buffer.readUInt16LE(cursor + 30);
    const commentLength = buffer.readUInt16LE(cursor + 32);
    const localOffset = buffer.readUInt32LE(cursor + 42);
    const name = buffer.toString('utf8', cursor + 46, cursor + 46 + nameLength);
    if (name.startsWith('/') || name.split('/').includes('..')) throw new Error('Invalid XLSX entry path.');
    if (buffer.readUInt32LE(localOffset) !== 0x04034b50) throw new Error('Invalid XLSX local entry.');
    const localNameLength = buffer.readUInt16LE(localOffset + 26);
    const localExtraLength = buffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    if (requiredEntries.has(name)) {
      const compressed = buffer.subarray(dataStart, dataStart + compressedSize);
      let data;
      if (method === 0) data = compressed;
      else if (method === 8) data = inflateRawSync(compressed, { maxOutputLength: MAX_XML_BYTES });
      else throw new Error('Unsupported XLSX compression method.');
      totalUncompressedBytes += data.length;
      if (totalUncompressedBytes > MAX_XML_BYTES) throw new Error('XLSX worksheet data exceeds the 10 MB processing limit.');
      entries.set(name, data.toString('utf8'));
    }
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

function parseXlsxProducts(buffer) {
  const entries = readZipEntries(buffer);
  const sheet = entries.get('xl/worksheets/sheet1.xml');
  if (!sheet) throw new Error('XLSX must contain a first worksheet.');
  const sharedXml = entries.get('xl/sharedStrings.xml') ?? '';
  const sharedStrings = [...sharedXml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/gi)]
    .map((match) => [...match[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/gi)]
      .map((item) => decodeXml(item[1])).join(''));
  const rows = [...sheet.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/gi)];
  if (rows.length < 2) throw new Error('XLSX worksheet must contain a header row and at least one record.');
  if (rows.length - 1 > MAX_ROWS) throw new Error(`Import supports at most ${MAX_ROWS} records.`);
  const cellValue = (cell) => {
    const type = cell.match(/\bt="([^"]+)"/)?.[1];
    const value = extractTag(cell, 'v');
    if (type === 's') return sharedStrings[Number(value)] ?? '';
    if (type === 'inlineStr') {
      const inline = cell.match(/<is\b[^>]*>([\s\S]*?)<\/is>/i)?.[1] ?? '';
      return [...inline.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/gi)]
        .map((item) => decodeXml(item[1])).join('');
    }
    return value;
  };
  const columnIndex = (reference) => {
    const letters = reference.match(/^[A-Z]+/)?.[0] ?? '';
    let result = 0;
    for (const letter of letters) result = result * 26 + letter.charCodeAt(0) - 64;
    return result - 1;
  };
  const matrix = rows.map((row) => {
    const cells = [...row[1].matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/gi)];
    const values = [];
    for (const cell of cells) {
      const reference = cell[1].match(/\br="([^"]+)"/)?.[1] ?? '';
      values[columnIndex(reference)] = cellValue(cell[0]);
    }
    return values;
  });
  const headers = matrix[0].map((value) => String(value ?? '').trim());
  return matrix.slice(1).filter((row) => row.some((value) => String(value ?? '').trim() !== ''))
    .map((row) => {
      const record = Object.fromEntries(headers.map((header, index) => [header, row[index] ?? '']));
      let variants;
      try { variants = JSON.parse(record.variants || '[]'); }
      catch { throw new Error('XLSX variants cells must contain valid JSON arrays.'); }
      return {
        ...record,
        price: String(record.price ?? '').trim() === '' ? Number.NaN : Number(record.price),
        description: record.description || null,
        unit: record.unit || undefined,
        seasonId: record.seasonId || null,
        variants: Array.isArray(variants)
          ? variants.map((variant) => ({ size: variant.size, stockQuantity: 0 }))
          : variants,
      };
    });
}

export function parseProductImportFile(file) {
  if (!file || !Buffer.isBuffer(file.buffer)) throw new Error('An import file is required.');
  const extension = file.originalname?.split('.').pop()?.toLowerCase();
  let records;
  if (extension === 'json') {
    let parsed;
    try { parsed = JSON.parse(file.buffer.toString('utf8')); }
    catch { throw new Error('JSON file is malformed.'); }
    records = Array.isArray(parsed) ? parsed : parsed?.products;
  } else if (extension === 'xml') {
    records = parseXmlProducts(file.buffer);
  } else if (extension === 'xlsx') {
    records = parseXlsxProducts(file.buffer);
  } else {
    throw new Error('Only XLSX, JSON and XML import files are supported.');
  }
  if (!Array.isArray(records) || records.length === 0) throw new Error('Import file must contain a non-empty products array.');
  if (records.length > MAX_ROWS) throw new Error(`Import supports at most ${MAX_ROWS} records.`);
  return records;
}

export function buildProductExportRecords(products) {
  return products.map((product) => ({
    productCode: product.productCode,
    name: product.name,
    description: product.description,
    categoryId: product.categoryId,
    categoryName: product.category.name,
    teamId: product.teamId,
    teamName: product.team.name,
    seasonId: product.seasonId,
    seasonName: product.season?.name ?? null,
    shirtType: product.shirtType,
    price: product.price,
    unit: product.unit,
    status: product.status,
    variants: product.variants.map((variant) => ({
      size: variant.size,
      stockQuantity: variant.stockQuantity,
      status: variant.status,
    })),
  }));
}
