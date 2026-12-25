import { Readable } from 'node:stream';
import { createDeflateRaw } from 'node:zlib';

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let value = n;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  crcTable[n] = value >>> 0;
}

function updateCrc(crc, buffer) {
  let value = crc;
  for (const byte of buffer) value = crcTable[(value ^ byte) & 0xff] ^ (value >>> 8);
  return value >>> 0;
}

function uint16(value) {
  const buffer = Buffer.alloc(2);
  buffer.writeUInt16LE(value);
  return buffer;
}

function uint32(value) {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32LE(value >>> 0);
  return buffer;
}

function xmlEscape(value) {
  return String(value ?? '').slice(0, 32767)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function safeCell(value) {
  const text = String(value ?? '');
  return /^[\s]*[=+\-@]/.test(text) ? "'" + text : text;
}

function columnName(index) {
  let value = index + 1;
  let result = '';
  while (value > 0) {
    const remainder = (value - 1) % 26;
    result = String.fromCharCode(65 + remainder) + result;
    value = Math.floor((value - 1) / 26);
  }
  return result;
}

function worksheetCell(value, column, row) {
  const reference = columnName(column) + row;
  return '<c r="' + reference + '" t="inlineStr"><is><t xml:space="preserve">'
    + xmlEscape(safeCell(value)) + '</t></is></c>';
}

async function *worksheetXml(rows, headers, mapValues) {
  yield Buffer.from('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>');
  yield Buffer.from('<row r="1">' + headers.map((value, index) => worksheetCell(value, index, 1)).join('') + '</row>');
  let rowNumber = 2;
  for await (const item of rows) {
    const values = mapValues(item, rowNumber - 1);
    yield Buffer.from('<row r="' + rowNumber + '">'
      + values.map((value, index) => worksheetCell(value, index, rowNumber)).join('')
      + '</row>');
    rowNumber += 1;
  }
  yield Buffer.from('</sheetData></worksheet>');
}

async function *zipEntry(name, source) {
  const nameBytes = Buffer.from(name);
  const localOffset = this.offset;
  const localHeader = Buffer.concat([
    uint32(0x04034b50), uint16(20), uint16(0x0008), uint16(8),
    uint16(0), uint16(0), uint32(0), uint32(0), uint32(0),
    uint16(nameBytes.length), uint16(0), nameBytes,
  ]);
  yield localHeader;
  this.offset += localHeader.length;

  let crc = 0xffffffff;
  let uncompressedSize = 0;
  let compressedSize = 0;
  async function *trackedSource() {
    for await (const chunkValue of source) {
      const chunk = Buffer.isBuffer(chunkValue) ? chunkValue : Buffer.from(chunkValue);
      crc = updateCrc(crc, chunk);
      uncompressedSize += chunk.length;
      yield chunk;
    }
  }

  const deflater = createDeflateRaw();
  const compressedStream = Readable.from(trackedSource()).pipe(deflater);
  for await (const chunk of compressedStream) {
    compressedSize += chunk.length;
    yield chunk;
    this.offset += chunk.length;
  }
  crc = (crc ^ 0xffffffff) >>> 0;
  const descriptor = Buffer.concat([
    uint32(0x08074b50), uint32(crc), uint32(compressedSize), uint32(uncompressedSize),
  ]);
  yield descriptor;
  this.offset += descriptor.length;

  return {
    nameBytes,
    localOffset,
    crc,
    compressedSize,
    uncompressedSize,
  };
}

async function *archive(entries) {
  const context = { offset: 0 };
  const centralEntries = [];
  for (const [name, source] of entries) {
    const entry = yield * zipEntry.call(context, name, source);
    centralEntries.push(entry);
  }

  const centralOffset = context.offset;
  for (const entry of centralEntries) {
    const header = Buffer.concat([
      uint32(0x02014b50), uint16(20), uint16(20), uint16(0x0008), uint16(8),
      uint16(0), uint16(0), uint32(entry.crc), uint32(entry.compressedSize),
      uint32(entry.uncompressedSize), uint16(entry.nameBytes.length),
      uint16(0), uint16(0), uint16(0), uint16(0), uint32(0),
      uint32(entry.localOffset), entry.nameBytes,
    ]);
    yield header;
    context.offset += header.length;
  }

  const centralSize = context.offset - centralOffset;
  yield Buffer.concat([
    uint32(0x06054b50), uint16(0), uint16(0),
    uint16(centralEntries.length), uint16(centralEntries.length),
    uint32(centralSize), uint32(centralOffset), uint16(0),
  ]);
}

function *staticText(value) {
  yield Buffer.from(value);
}

export function createAuditLogWorkbook(rows) {
  const entries = [
    ['[Content_Types].xml', staticText('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
      + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
      + '<Default Extension="xml" ContentType="application/xml"/>'
      + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
      + '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
      + '</Types>')],
    ['_rels/.rels', staticText('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
      + '</Relationships>')],
    ['xl/workbook.xml', staticText('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
      + 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
      + '<sheets><sheet name="Audit Logs" sheetId="1" r:id="rId1"/></sheets></workbook>')],
    ['xl/_rels/workbook.xml.rels', staticText('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
      + '</Relationships>')],
    ['xl/worksheets/sheet1.xml', worksheetXml(rows, [
      'STT', 'Admin thực hiện', 'Hành động', 'Đối tượng liên quan', 'Thời điểm', 'Kết quả', 'Nguyên nhân thất bại',
    ], (item, rowNumber) => {
      const entity = item.entityLabelSnapshot || [item.entityType, item.entityId].filter(Boolean).join(': ');
      const localDate = new Date(item.createdAt.getTime() + 7 * 60 * 60 * 1000).toISOString().replace('T', ' ').replace('Z', ' UTC+7');
      return [rowNumber, item.actorNameSnapshot, item.action, entity, localDate, item.result, item.result === 'SUCCESS' ? '' : item.reason];
    })],
  ];
  return Readable.from(archive(entries));
}

export function createProductWorkbook(rows) {
  const headers = [
    'productCode', 'name', 'description', 'categoryId', 'categoryName',
    'teamId', 'teamName', 'seasonId', 'seasonName', 'shirtType', 'price',
    'unit', 'status', 'variants',
  ];
  const entries = [
    ['[Content_Types].xml', staticText('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
      + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
      + '<Default Extension="xml" ContentType="application/xml"/>'
      + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
      + '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
      + '</Types>')],
    ['_rels/.rels', staticText('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
      + '</Relationships>')],
    ['xl/workbook.xml', staticText('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
      + 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
      + '<sheets><sheet name="Products" sheetId="1" r:id="rId1"/></sheets></workbook>')],
    ['xl/_rels/workbook.xml.rels', staticText('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
      + '</Relationships>')],
    ['xl/worksheets/sheet1.xml', worksheetXml(rows, headers, (item) => [
      item.productCode, item.name, item.description, item.categoryId, item.categoryName,
      item.teamId, item.teamName, item.seasonId, item.seasonName, item.shirtType,
      item.price, item.unit, item.status, JSON.stringify(item.variants),
    ])],
  ];
  return Readable.from(archive(entries));
}
