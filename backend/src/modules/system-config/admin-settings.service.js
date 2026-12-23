import { Prisma } from '@prisma/client';
import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';
import { notificationEvents } from '../notifications/notification-events.service.js';

const DEFAULT_LOW_STOCK_THRESHOLD = 5;
const CONFIG_KEYS = {
  shippingFee: 'shipping_fee',
  lowStockThreshold: 'low_stock_threshold',
};

function readNonNegativeInteger(value, key) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new AppError(503, 'SYSTEM_CONFIGURATION_INVALID', `System configuration ${key} is invalid.`);
  }
  return value;
}

function mapSettings(rows) {
  const values = new Map(rows.map((row) => [row.configKey, row.configValue]));
  const shippingValue = values.has(CONFIG_KEYS.shippingFee)
    ? readNonNegativeInteger(values.get(CONFIG_KEYS.shippingFee), CONFIG_KEYS.shippingFee)
    : null;
  const lowStockValue = values.has(CONFIG_KEYS.lowStockThreshold)
    ? readNonNegativeInteger(values.get(CONFIG_KEYS.lowStockThreshold), CONFIG_KEYS.lowStockThreshold)
    : DEFAULT_LOW_STOCK_THRESHOLD;
  return {
    shippingFee: shippingValue,
    lowStockThreshold: lowStockValue,
  };
}

export async function getAdminSettings() {
  const rows = await prisma.systemConfiguration.findMany({
    where: { configKey: { in: Object.values(CONFIG_KEYS) } },
    select: { configKey: true, configValue: true },
  });
  return mapSettings(rows);
}

export async function updateAdminSettings(adminId, input) {
  const result = await prisma.$transaction(async (tx) => {
    const admin = await tx.account.findFirst({
      where: { id: adminId, role: 'ADMIN', status: 'ACTIVE' },
      select: { id: true, fullName: true },
    });
    if (!admin) {
      throw new AppError(403, 'ADMIN_ACCOUNT_INVALID', 'Active Admin account is required.');
    }

    const entries = Object.entries(input)
      .map(([field, value]) => [CONFIG_KEYS[field], field, value])
      .sort(([keyA], [keyB]) => keyA.localeCompare(keyB));

    for (const [configKey] of entries) {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'nnkb:system-config:' + configKey})::bigint)`;
    }

    const existingRows = await tx.systemConfiguration.findMany({
      where: { configKey: { in: entries.map(([key]) => key) } },
      select: { configKey: true, configValue: true },
    });
    const existing = new Map(existingRows.map((row) => [row.configKey, row.configValue]));
    const oldSettings = mapSettings(existingRows);
    const changedKeys = [];

    for (const [configKey, field, value] of entries) {
      const current = existing.has(configKey)
        ? readNonNegativeInteger(existing.get(configKey), configKey)
        : (field === 'lowStockThreshold' ? DEFAULT_LOW_STOCK_THRESHOLD : null);
      if (current === value) continue;

      await tx.systemConfiguration.upsert({
        where: { configKey },
        create: {
          configKey,
          configValue: value,
          description: field === 'shippingFee'
            ? 'Shipping fee applied to newly created orders.'
            : 'Global low-stock threshold for inventory warnings.',
          updatedByAdminId: admin.id,
        },
        update: {
          configValue: value,
          updatedByAdminId: admin.id,
        },
      });
      changedKeys.push(field);
    }

    const updatedRows = await tx.systemConfiguration.findMany({
      where: { configKey: { in: Object.values(CONFIG_KEYS) } },
      select: { configKey: true, configValue: true },
    });
    const settings = mapSettings(updatedRows);
    const auditData = changedKeys.length > 0
      ? {
        actorAccountId: admin.id,
        actorNameSnapshot: admin.fullName,
        action: 'ADMIN_SETTINGS_UPDATED',
        entityType: 'SYSTEM_CONFIGURATION',
        entityLabelSnapshot: 'Business settings',
        result: 'SUCCESS',
        oldData: Object.fromEntries(changedKeys.map((key) => [key, oldSettings[key]])),
        newData: Object.fromEntries(changedKeys.map((key) => [key, settings[key]])),
        metadata: { changedKeys },
      }
      : null;

    return { settings, changed: changedKeys.length > 0, changedKeys, auditData };
  }, {
    isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
  });

  if (result.auditData) {
    await notificationEvents.writeAuditLog(result.auditData);
  }

  const { auditData, ...response } = result;
  return response;
}


export async function clearAdminShippingFee(adminId) {
  const result = await prisma.$transaction(async (tx) => {
    const admin = await tx.account.findFirst({ where: { id: adminId, role: 'ADMIN', status: 'ACTIVE' }, select: { id: true, fullName: true } });
    if (!admin) throw new AppError(403, 'ADMIN_ACCOUNT_INVALID', 'Active Admin account is required.');
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('nnkb:system-config:shipping_fee')::bigint)`;
    const existing = await tx.systemConfiguration.findUnique({ where: { configKey: CONFIG_KEYS.shippingFee }, select: { configValue: true } });
    if (!existing) return { settings: mapSettings(await tx.systemConfiguration.findMany({ where: { configKey: { in: Object.values(CONFIG_KEYS) } }, select: { configKey: true, configValue: true } })), changed: false, auditData: null };
    await tx.systemConfiguration.delete({ where: { configKey: CONFIG_KEYS.shippingFee } });
    const rows = await tx.systemConfiguration.findMany({ where: { configKey: { in: Object.values(CONFIG_KEYS) } }, select: { configKey: true, configValue: true } });
    return { settings: mapSettings(rows), changed: true, auditData: { actorAccountId: admin.id, actorNameSnapshot: admin.fullName, action: 'ADMIN_SETTINGS_UPDATED', entityType: 'SYSTEM_CONFIGURATION', entityLabelSnapshot: 'Shipping fee', result: 'SUCCESS', oldData: { shippingFee: readNonNegativeInteger(existing.configValue, CONFIG_KEYS.shippingFee) }, newData: { shippingFee: null }, metadata: { changedKeys: ['shippingFee'], operation: 'CLEAR' } } };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
  if (result.auditData) await notificationEvents.writeAuditLog(result.auditData);
  const { auditData, ...response } = result;
  return response;
}
