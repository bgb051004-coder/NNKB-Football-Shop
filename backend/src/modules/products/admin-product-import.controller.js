import { createProductWorkbook } from '../audit-logs/xlsx-stream.js';
import {
  exportAdminProducts,
  importAdminProducts,
} from './admin-product-import.service.js';

function xmlEscape(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function productsToXml(products) {
  const records = products.map((product) => `  <product>
    <productCode>${xmlEscape(product.productCode)}</productCode>
    <name>${xmlEscape(product.name)}</name>
    <description>${xmlEscape(product.description)}</description>
    <categoryId>${xmlEscape(product.categoryId)}</categoryId>
    <categoryName>${xmlEscape(product.categoryName)}</categoryName>
    <teamId>${xmlEscape(product.teamId)}</teamId>
    <teamName>${xmlEscape(product.teamName)}</teamName>
    <seasonId>${xmlEscape(product.seasonId)}</seasonId>
    <seasonName>${xmlEscape(product.seasonName)}</seasonName>
    <shirtType>${xmlEscape(product.shirtType)}</shirtType>
    <price>${xmlEscape(product.price)}</price>
    <unit>${xmlEscape(product.unit)}</unit>
    <status>${xmlEscape(product.status)}</status>
    <variants>
${product.variants.map((variant) => `      <variant><size>${xmlEscape(variant.size)}</size><stockQuantity>${xmlEscape(variant.stockQuantity)}</stockQuantity><status>${xmlEscape(variant.status)}</status></variant>`).join('\n')}
    </variants>
  </product>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<products>\n${records}\n</products>\n`;
}

export async function importAdminProductsController(req, res) {
  const result = await importAdminProducts(req.file, req.account.id);
  return res.status(200).json({
    success: true,
    data: result,
    message: 'Product import processed.',
  });
}

export async function exportAdminProductsController(req, res, next) {
  try {
    const products = await exportAdminProducts(req.validatedQuery);
    const format = req.validatedQuery.format;
    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="products.json"');
      return res.status(200).send(JSON.stringify({ products }, null, 2));
    }
    if (format === 'xml') {
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="products.xml"');
      return res.status(200).send(productsToXml(products));
    }
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="products.xlsx"');
    res.status(200);
    createProductWorkbook(products).on('error', next).pipe(res);
    return undefined;
  } catch (error) {
    return next(error);
  }
}
