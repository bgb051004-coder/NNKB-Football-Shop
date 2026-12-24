import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { AppError } from '../../utils/app-error.js';
import {
  getAuditLog,
  getAuditLogExportSnapshot,
  iterateAuditLogs,
  listAuditLogs,
  recordAuditLogExport,
} from './audit-log.service.js';
import { createAuditLogWorkbook } from './xlsx-stream.js';

const activeExports = new Set();

function utcPlusSevenFilenameDate(date) {
  const local = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const pad = (value) => String(value).padStart(2, '0');
  return [
    local.getUTCFullYear(),
    pad(local.getUTCMonth() + 1),
    pad(local.getUTCDate()),
    '_',
    pad(local.getUTCHours()),
    pad(local.getUTCMinutes()),
    pad(local.getUTCSeconds()),
  ].join('');
}


function escapeXml(value) {
  return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
}

async function *jsonAuditStream(rows) {
  yield '[';
  let first = true;
  for await (const row of rows) {
    if (!first) yield ',';
    first = false;
    yield JSON.stringify(row);
  }
  yield ']';
}

async function *xmlAuditStream(rows) {
  yield '<?xml version="1.0" encoding="UTF-8"?>\n<auditLogs>';
  for await (const row of rows) {
    yield '<auditLog>';
    for (const [key, value] of Object.entries(row)) {
      const content = value instanceof Date ? value.toISOString() : value && typeof value === 'object' ? JSON.stringify(value) : value ?? '';
      yield '<' + key + '>' + escapeXml(content) + '</' + key + '>';
    }
    yield '</auditLog>';
  }
  yield '</auditLogs>';
}

export async function listAuditLogsController(req, res) {
  const result = await listAuditLogs(req.validatedQuery);
  return res.status(200).json({
    success: true,
    data: result,
    message: 'Audit logs retrieved successfully.',
  });
}

export async function getAuditLogController(req, res) {
  const auditLog = await getAuditLog(req.validatedParams.auditLogId);
  return res.status(200).json({
    success: true,
    data: { auditLog },
    message: 'Audit log retrieved successfully.',
  });
}

export async function exportAuditLogsController(req, res) {
  const sessionKey = req.sessionID || req.account.id;
  if (activeExports.has(sessionKey)) {
    throw new AppError(409, 'AUDIT_LOG_EXPORT_IN_PROGRESS', 'An audit log export is already running for this session.');
  }
  activeExports.add(sessionKey);

  const exportId = randomUUID();
  const filters = {
    action: req.validatedQuery.action ?? null,
    result: req.validatedQuery.result ?? null,
    entityType: req.validatedQuery.entityType ?? null,
    keyword: req.validatedQuery.keyword ?? null,
    from: req.validatedQuery.from ?? null,
    to: req.validatedQuery.to ?? null,
  };
  let recordCount = 0;
  let exportResult = 'FAILURE';
  let failureReason = null;

  try {
    const snapshot = await getAuditLogExportSnapshot(req.validatedQuery);
    recordCount = snapshot.recordCount;
    const rows = iterateAuditLogs(snapshot.where);

    const format = req.validatedQuery.format ?? 'xlsx';
    const stamp = utcPlusSevenFilenameDate(new Date());
    res.status(200);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Export-Id', exportId);
    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="admin-audit-log_' + stamp + '.json"');
      await pipeline(Readable.from(jsonAuditStream(rows)), res);
    } else if (format === 'xml') {
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="admin-audit-log_' + stamp + '.xml"');
      await pipeline(Readable.from(xmlAuditStream(rows)), res);
    } else {
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="admin-audit-log_' + stamp + '.xlsx"');
      await pipeline(createAuditLogWorkbook(rows), res);
    }
    exportResult = 'SUCCESS';
  } catch (error) {
    failureReason = error instanceof Error ? error.message.slice(0, 2000) : 'Unknown export failure';
    if (!res.headersSent) throw error;
    res.destroy(error);
  } finally {
    await recordAuditLogExport({
      adminId: req.account.id,
      result: exportResult,
      recordCount,
      filters,
      reason: failureReason,
    });
    activeExports.delete(sessionKey);
  }
}
