// Bỏ chữ DEMO khỏi dữ liệu do seed-admin-demo.js tạo. Chỉ đổi chữ hiển thị, không xóa bản ghi nào.
import { writeFile } from 'node:fs/promises';
import { normalizeCatalogName } from '../../src/modules/catalog/name-normalization.js';

const PREFIX = 'DEMO - ';
const clean = (text) => (text.startsWith(PREFIX) ? text.slice(PREFIX.length) : text);
const oldOrders = { idempotencyKey: { startsWith: 'DEMO-' } };

export async function readOldSamples(db) {
  const named = { where: { name: { startsWith: PREFIX } }, select: { id: true, name: true, description: true } };
  const [categories, teams, seasons, products, accounts, addresses, orders, orderItems, histories, statistics] = await Promise.all([
    db.category.findMany(named),
    db.team.findMany(named),
    db.season.findMany(named),
    db.product.findMany({ where: { productCode: { startsWith: 'DEMO-' } }, select: { id: true, productCode: true, name: true, description: true } }),
    db.account.findMany({
      where: { OR: [{ fullName: { startsWith: PREFIX } }, { email: { startsWith: 'demo.customer' } }] },
      select: { id: true, fullName: true, email: true },
    }),
    db.address.findMany({
      where: { OR: [{ recipientName: { startsWith: PREFIX } }, { detailAddress: { startsWith: PREFIX } }] },
      select: { id: true, recipientName: true, detailAddress: true },
    }),
    db.order.findMany({
      where: { ...oldOrders, OR: [{ recipientNameSnapshot: { startsWith: PREFIX } }, { detailAddressSnapshot: { startsWith: PREFIX } }] },
      select: { id: true, recipientNameSnapshot: true, detailAddressSnapshot: true, updatedAt: true },
    }),
    db.orderItem.findMany({ where: { productCodeSnapshot: { startsWith: 'DEMO-' } }, select: { id: true, productCodeSnapshot: true, productNameSnapshot: true } }),
    db.orderStatusHistory.findMany({
      where: { order: oldOrders, OR: [{ reason: { startsWith: PREFIX } }, { changedByNameSnapshot: { startsWith: PREFIX } }] },
      select: { id: true, reason: true, changedByNameSnapshot: true },
    }),
    db.businessStatistic.findMany({ where: { dimensionLabelSnapshot: { startsWith: PREFIX } }, select: { id: true, dimensionLabelSnapshot: true } }),
  ]);
  return { categories, teams, seasons, products, accounts, addresses, orders, orderItems, histories, statistics };
}

export const countOldSamples = (old) => Object.values(old).reduce((sum, rows) => sum + rows.length, 0);

export async function backUpOldSamples(old, directory) {
  const file = new URL(`old-samples-${Date.now()}.local.json`, directory);
  await writeFile(file, `${JSON.stringify(old, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
}

export async function renameOldSamples(tx, old) {
  const catalogName = (name) => (clean(name) === 'Việt Nam' ? 'Đội tuyển Việt Nam' : clean(name));
  for (const [model, rows] of [[tx.category, old.categories], [tx.team, old.teams]]) {
    for (const row of rows) {
      const name = catalogName(row.name);
      await model.update({ where: { id: row.id }, data: { name, normalizedName: normalizeCatalogName(name), description: null } });
    }
  }
  for (const row of old.seasons) await tx.season.update({ where: { id: row.id }, data: { name: clean(row.name), description: null } });
  for (const row of old.products) {
    await tx.product.update({
      where: { id: row.id },
      data: { productCode: row.productCode.replace(/^DEMO-/, 'AO-'), name: `Áo ${clean(row.name).replace(' áo tập', ' tập luyện')}`, description: null },
    });
  }
  for (const row of old.accounts) await tx.account.update({ where: { id: row.id }, data: { fullName: clean(row.fullName), email: row.email.replace(/^demo\.customer/, 'khach') } });
  for (const row of old.addresses) {
    await tx.address.update({ where: { id: row.id }, data: { recipientName: clean(row.recipientName), detailAddress: clean(row.detailAddress) } });
  }
  for (const row of old.orders) {
    await tx.order.update({
      where: { id: row.id },
      data: { recipientNameSnapshot: clean(row.recipientNameSnapshot), detailAddressSnapshot: clean(row.detailAddressSnapshot), updatedAt: row.updatedAt },
    });
  }
  for (const row of old.orderItems) {
    await tx.orderItem.update({
      where: { id: row.id },
      data: { productCodeSnapshot: row.productCodeSnapshot.replace(/^DEMO-/, 'AO-'), productNameSnapshot: `Áo ${clean(row.productNameSnapshot).replace(' áo tập', ' tập luyện')}` },
    });
  }
  for (const row of old.histories) {
    await tx.orderStatusHistory.update({ where: { id: row.id }, data: { reason: null, changedByNameSnapshot: clean(row.changedByNameSnapshot) } });
  }
  for (const row of old.statistics) {
    await tx.businessStatistic.update({ where: { id: row.id }, data: { dimensionLabelSnapshot: `Áo ${clean(row.dimensionLabelSnapshot)}` } });
  }
}
