import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';

const auditLogSelect = {
  id: true,
  actorAccountId: true,
  actorNameSnapshot: true,
  action: true,
  entityType: true,
  entityId: true,
  entityLabelSnapshot: true,
  result: true,
  oldData: true,
  newData: true,
  metadata: true,
  reason: true,
  createdAt: true,
};

function dateRangeWhere(query) {
  if (!query.from) return {};
  const from = new Date(query.from + 'T00:00:00.000Z');
  const to = new Date(query.to + 'T00:00:00.000Z');
  to.setUTCDate(to.getUTCDate() + 1);
  return { createdAt: { gte: from, lt: to } };
}

async function buildAuditLogWhere(query, snapshotAt) {
  const and = [];
  if (query.action) and.push({ action: query.action });
  if (query.result) and.push({ result: query.result });
  if (query.entityType) and.push({ entityType: query.entityType });
  if (query.from) and.push(dateRangeWhere(query));
  if (snapshotAt) and.push({ createdAt: { lte: snapshotAt } });

  if (query.keyword) {
    const products = await prisma.product.findMany({
      where: {
        OR: [
          { name: { contains: query.keyword, mode: 'insensitive' } },
          { productCode: { contains: query.keyword, mode: 'insensitive' } },
        ],
      },
      select: { id: true },
      take: 5000,
    });
    and.push({
      OR: [
        { entityLabelSnapshot: { contains: query.keyword, mode: 'insensitive' } },
        ...(products.length ? [{
          entityType: 'PRODUCT',
          entityId: { in: products.map((product) => product.id) },
        }] : []),
      ],
    });
  }

  return and.length ? { AND: and } : {};
}

export async function listAuditLogs(query) {
  const where = await buildAuditLogWhere(query);
  const [totalItems, items] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      select: auditLogSelect,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / query.limit),
    },
  };
}

export async function getAuditLog(auditLogId) {
  const auditLog = await prisma.auditLog.findUnique({
    where: { id: auditLogId },
    select: auditLogSelect,
  });
  if (!auditLog) {
    throw new AppError(404, 'AUDIT_LOG_NOT_FOUND', 'Audit log was not found.');
  }
  return auditLog;
}

export async function getAuditLogExportSnapshot(query) {
  const snapshotAt = new Date();
  const where = await buildAuditLogWhere(query, snapshotAt);
  const recordCount = await prisma.auditLog.count({ where });
  return { where, recordCount, snapshotAt };
}

export async function *iterateAuditLogs(where, batchSize = 500) {
  let skip = 0;
  while (true) {
    const batch = await prisma.auditLog.findMany({
      where,
      select: {
        actorNameSnapshot: true,
        action: true,
        entityType: true,
        entityId: true,
        entityLabelSnapshot: true,
        result: true,
        reason: true,
        createdAt: true,
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip,
      take: batchSize,
    });
    if (batch.length === 0) return;
    for (const item of batch) yield item;
    skip += batch.length;
    if (batch.length < batchSize) return;
  }
}

export async function recordAuditLogExport({
  adminId,
  result,
  recordCount,
  filters,
  reason,
}) {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const admin = await prisma.account.findFirst({
        where: { id: adminId, role: 'ADMIN' },
        select: { fullName: true },
      });
      await prisma.auditLog.create({
        data: {
          actorAccountId: adminId,
          actorNameSnapshot: admin?.fullName ?? 'Unknown Admin',
          action: 'ADMIN_AUDIT_LOG_EXPORTED',
          entityType: 'AUDIT_LOG',
          entityLabelSnapshot: 'Audit log export',
          result,
          reason: reason ?? null,
          metadata: {
            recordCount,
            filters,
            exportResult: result,
          },
        },
      });
      return;
    } catch (error) {
      lastError = error;
    }
  }
  console.error('Failed to persist AuditLog export event after 3 attempts.', lastError);
}
