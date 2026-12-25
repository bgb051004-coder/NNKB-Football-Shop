import { Prisma } from '@prisma/client';
import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';
import { notificationEvents } from '../notifications/notification-events.service.js';

const CONFIG_KEY = 'store_announcement';

function readAnnouncement(value) {
  return {
    enabled: value?.enabled === true,
    text: typeof value?.text === 'string' ? value.text : '',
  };
}

export async function getAnnouncement(client = prisma) {
  const row = await client.systemConfiguration.findUnique({
    where: { configKey: CONFIG_KEY },
    select: { configValue: true },
  });
  return readAnnouncement(row?.configValue);
}

/** Public view: draft text stays private while the announcement is disabled. */
export async function getPublicAnnouncement() {
  const { enabled, text } = await getAnnouncement();
  return enabled && text ? { text } : null;
}

export async function updateAnnouncement(adminId, { enabled, text }) {
  const next = { enabled, text };
  const { auditData, ...response } = await prisma.$transaction(async (tx) => {
    const admin = await tx.account.findFirst({
      where: { id: adminId, role: 'ADMIN', status: 'ACTIVE' },
      select: { id: true, fullName: true },
    });
    if (!admin) {
      throw new AppError(403, 'ADMIN_ACCOUNT_INVALID', 'Active Admin account is required.');
    }
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'nnkb:system-config:' + CONFIG_KEY})::bigint)`;

    const current = await getAnnouncement(tx);
    if (current.enabled === enabled && current.text === text) {
      return { announcement: current, changed: false, auditData: null };
    }
    await tx.systemConfiguration.upsert({
      where: { configKey: CONFIG_KEY },
      create: {
        configKey: CONFIG_KEY,
        configValue: next,
        description: 'Announcement shown at the top of the store.',
        updatedByAdminId: admin.id,
      },
      update: { configValue: next, updatedByAdminId: admin.id },
    });
    return {
      announcement: next,
      changed: true,
      auditData: {
        actorAccountId: admin.id,
        actorNameSnapshot: admin.fullName,
        action: 'ADMIN_SETTINGS_UPDATED',
        entityType: 'SYSTEM_CONFIGURATION',
        entityLabelSnapshot: 'Store announcement',
        result: 'SUCCESS',
        oldData: current,
        newData: next,
        metadata: { changedKeys: ['announcement'] },
      },
    };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });

  if (auditData) await notificationEvents.writeAuditLog(auditData);
  return response;
}
