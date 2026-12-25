// Tạo dữ liệu mẫu cho cửa hàng trên Development DB. Chạy: npm run seed:store
// Chạy lại không nhân đôi: đơn mẫu đã có thì giữ nguyên toàn bộ.
import { randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import bcrypt from 'bcrypt';
import prisma from '../../src/config/prisma.js';
import { assertDevelopmentDatabaseUrl } from '../../src/config/development-environment.js';
import { normalizeCatalogName } from '../../src/modules/catalog/name-normalization.js';
import { SEED_ID_PREFIX, generateStoreData } from './generate.js';
import { ensurePhotoFolders } from './photo-folders.js';
import { backUpOldSamples, countOldSamples, readOldSamples, renameOldSamples } from './rename-old-samples.js';

const HERE = new URL('./', import.meta.url);
const ACCOUNTS_FILE = new URL('accounts.local.json', HERE);
const CHUNK = 1000;

const readJson = async (name) => JSON.parse(await readFile(new URL(name, HERE), 'utf8'));

async function readAccountsFile() {
  try {
    return JSON.parse(await readFile(ACCOUNTS_FILE, 'utf8')).accounts;
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

// Luôn có chữ và số để qua luật mật khẩu của hệ thống.
const newPassword = () => `${randomBytes(9).toString('base64url')}k7`;

async function createAccountsFile(accounts) {
  const rows = accounts.map(({ email, role, fullName }) => ({ role, email, fullName, password: newPassword() }));
  const note = 'Mật khẩu sinh ngẫu nhiên, chỉ dùng cho Development DB. Không commit, không gửi cho người khác.';
  await writeFile(ACCOUNTS_FILE, `${JSON.stringify({ note, accounts: rows }, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
  return rows;
}

async function hashPasswords(rows) {
  const hashes = await Promise.all(rows.map(({ password }) => bcrypt.hash(password, 10)));
  return new Map(rows.map(({ email }, index) => [email, hashes[index]]));
}

async function insert(model, rows) {
  for (let start = 0; start < rows.length; start += CHUNK) {
    const data = rows.slice(start, start + CHUNK);
    const { count } = await model.createMany({ data });
    if (count !== data.length) throw new Error('Số bản ghi tạo ra không khớp.');
  }
}

// Dùng lại danh mục trùng tên đã có sẵn, trả về map từ ID mẫu sang ID thật.
async function insertCatalog(model, rows, findExisting, toData) {
  const ids = new Map();
  for (const row of rows) {
    const existing = await findExisting(row);
    if (!existing) await model.create({ data: toData(row) });
    else if (row.description && !existing.description) await model.update({ where: { id: existing.id }, data: { description: row.description } });
    ids.set(row.id, existing?.id ?? row.id);
  }
  return ids;
}

async function insertAll(tx, data, hashes) {
  await insert(tx.account, data.accounts.map((account) => ({ ...account, passwordHash: hashes.get(account.email) })));
  await insert(tx.address, data.addresses);

  const withKey = ({ version: _version, ...row }) => ({ ...row, normalizedName: normalizeCatalogName(row.name) });
  const byKey = (model) => (row) => model.findUnique({ where: { normalizedName: normalizeCatalogName(row.name) } });
  const categoryIds = await insertCatalog(tx.category, data.categories, byKey(tx.category), withKey);
  const teamIds = await insertCatalog(tx.team, data.teams, byKey(tx.team), withKey);
  const seasonIds = await insertCatalog(tx.season, data.seasons, (row) => tx.season.findFirst({ where: { name: row.name } }), (row) => row);

  await insert(tx.product, data.products.map((product) => ({
    ...product,
    categoryId: categoryIds.get(product.categoryId), teamId: teamIds.get(product.teamId), seasonId: seasonIds.get(product.seasonId),
  })));
  await insert(tx.productVariant, data.variants);
  await insert(tx.coupon, data.coupons);

  // Lấy mã đơn từ đúng sequence của hệ thống để không trùng với đơn đặt trên web.
  const codes = await tx.$queryRaw`
    SELECT nextval('order_code_seq'::regclass) AS value FROM generate_series(1, ${data.orders.length}::int)
  `;
  const numbers = codes.map(({ value }) => BigInt(value)).sort((a, b) => (a < b ? -1 : 1));
  await insert(tx.order, data.orders.map((order, index) => ({ ...order, orderCode: `DH-${String(numbers[index]).padStart(6, '0')}` })));
  await insert(tx.orderItem, data.orderItems);
  await insert(tx.orderStatusHistory, data.histories);
  await insert(tx.inventoryAdjustment, data.adjustments);
  await insert(tx.deliveryFailure, data.failures);
  await insert(tx.cODPayment, data.payments);

  // Cộng thêm vào thống kê ngày giống lúc hệ thống giao đơn, không ghi đè số đang có.
  for (let start = 0; start < data.statistics.length; start += CHUNK) {
    const rows = data.statistics.slice(start, start + CHUNK).map((row) => ({
      ...row, statisticDate: row.statisticDate.toISOString().slice(0, 10), metricValue: row.metricValue.toString(),
    }));
    await tx.$executeRaw`
      INSERT INTO business_statistics
        (id, statistic_date, metric_type, dimension_type, dimension_key, dimension_label_snapshot, metric_value, updated_at)
      SELECT gen_random_uuid(), r."statisticDate"::date, r."metricType"::statistic_metric_type, r."dimensionType"::statistic_dimension_type,
        r."dimensionKey", r."dimensionLabelSnapshot", r."metricValue"::bigint, now()
      FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) AS r("statisticDate" text, "metricType" text, "dimensionType" text,
        "dimensionKey" text, "dimensionLabelSnapshot" text, "metricValue" text)
      ON CONFLICT (statistic_date, metric_type, dimension_type, dimension_key)
      DO UPDATE SET metric_value = business_statistics.metric_value + EXCLUDED.metric_value, updated_at = now()
    `;
  }
}

async function main() {
  assertDevelopmentDatabaseUrl(process.env.DATABASE_URL);
  const [config, provinces] = await Promise.all([readJson('config.json'), readJson('provinces.json')]);
  const seedOrders = { idempotencyKey: { startsWith: 'seed-order-' } };
  const seedAccounts = { email: { endsWith: `@${config.emailDomain}` } };

  const old = await readOldSamples(prisma);
  const oldCount = countOldSamples(old);
  if (oldCount) await backUpOldSamples(old, HERE);

  const [orderCount, existingAccounts] = await Promise.all([
    prisma.order.count({ where: seedOrders }),
    prisma.account.findMany({ where: seedAccounts, select: { id: true, email: true, role: true, fullName: true } }),
  ]);
  const seeded = orderCount > 0;
  if (!seeded && existingAccounts.length) throw new Error('Có tài khoản mẫu nhưng không có đơn mẫu. Dừng lại để không tạo dữ liệu lệch.');

  const data = seeded ? null : generateStoreData({ config, provinces, now: new Date() });
  let credentials = await readAccountsFile();
  const isNewFile = !credentials;
  credentials ??= await createAccountsFile(seeded ? existingAccounts : data.accounts);

  if (!seeded || oldCount || isNewFile) {
    const hashes = !seeded || isNewFile ? await hashPasswords(credentials) : null;
    if (data && data.accounts.some(({ email }) => !hashes.has(email))) {
      throw new Error('accounts.local.json không khớp cấu hình hiện tại. Đổi tên file cũ rồi chạy lại.');
    }
    await prisma.$transaction(async (tx) => {
      if (oldCount) await renameOldSamples(tx, old);
      if (data) await insertAll(tx, data, hashes);
      else if (isNewFile) {
        for (const { id, email } of existingAccounts) await tx.account.update({ where: { id }, data: { passwordHash: hashes.get(email) } });
      }
    }, { maxWait: 10_000, timeout: 120_000 });
  }

  const products = await prisma.product.findMany({ select: { productCode: true } });
  await ensurePhotoFolders(products.map(({ productCode }) => productCode));

  const ofSeedOrder = { order: seedOrders };
  const [{ count: seedProducts }] = await prisma.$queryRaw`SELECT count(*)::int AS count FROM products WHERE id::text LIKE ${`${SEED_ID_PREFIX}%`}`;
  const counts = {
    'sản phẩm (toàn DB)': await prisma.product.count(),
    'sản phẩm mẫu': seedProducts,
    'khách mẫu': await prisma.account.count({ where: { ...seedAccounts, role: 'CUSTOMER' } }),
    'quản trị mẫu': await prisma.account.count({ where: { ...seedAccounts, role: 'ADMIN' } }),
    'đơn mẫu': await prisma.order.count({ where: seedOrders }),
    'dòng hàng': await prisma.orderItem.count({ where: ofSeedOrder }),
    'lịch sử trạng thái': await prisma.orderStatusHistory.count({ where: ofSeedOrder }),
    'lịch sử kho (toàn DB)': await prisma.inventoryAdjustment.count(),
    'phiếu thu COD': await prisma.cODPayment.count({ where: ofSeedOrder }),
    'thống kê ngày (toàn DB)': await prisma.businessStatistic.count(),
  };
  console.log(seeded ? 'Dữ liệu mẫu đã có, không tạo thêm.' : 'Đã tạo dữ liệu mẫu.');
  if (oldCount) console.log(`Đã bỏ chữ DEMO ở ${oldCount} bản ghi cũ.`);
  if (isNewFile) console.log('Mật khẩu nằm trong backend/scripts/seed-store/accounts.local.json.');
  console.table(counts);
}

main()
  .catch((error) => {
    console.error('Không tạo được dữ liệu mẫu:', error?.message ?? 'Unknown error');
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
