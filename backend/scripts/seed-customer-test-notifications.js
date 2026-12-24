import {
  DEVELOPMENT_DATABASE_IDENTITY,
  assertDevelopmentDatabaseUrl,
  loadDevelopmentEnvironment,
} from '../src/config/development-environment.js';

const CONFIRMATION_FLAG = '--confirm-dev-notification-seed';
const EMAIL = 'customer.test@nnkb.test';
const DEMO_NOTIFICATIONS = [
  {
    eventKey: 'DEMO_CUSTOMER_TEST_WELCOME_20261224',
    type: 'ACCOUNT_UNLOCKED',
    title: 'Chào mừng bạn đến với 12SPORT',
    content: 'Đây là thông báo mẫu dành cho tài khoản Customer Test. Chúc bạn có trải nghiệm mua sắm áo bóng đá thật thuận tiện tại 12SPORT.',
  },
  {
    eventKey: 'DEMO_CUSTOMER_TEST_ORDER_UPDATE_20261224',
    type: 'ORDER_CREATED',
    title: 'Thông báo cập nhật đơn hàng',
    content: 'Đây là thông báo mẫu thứ hai để kiểm tra khu vực thông báo và số lượng thông báo chưa đọc trên Header.',
  },
];

async function main() {
  if (process.argv.length !== 3 || process.argv[2] !== CONFIRMATION_FLAG) {
    throw new Error('Thiếu cờ xác nhận. Chạy bằng: npm run seed:customer-test-notifications');
  }

  const identity = loadDevelopmentEnvironment();
  assertDevelopmentDatabaseUrl(process.env.DATABASE_URL);
  if (identity !== DEVELOPMENT_DATABASE_IDENTITY) {
    throw new Error('Từ chối: chỉ cho phép database dev NNKB đã phê duyệt.');
  }

  console.log('Database target: ' + identity);
  process.stdout.write('Nhập chính xác "' + identity + '" để tạo thông báo mẫu cho ' + EMAIL + ': ');
  const { createInterface } = await import('node:readline/promises');
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  let confirmation;
  try { confirmation = await prompt.question(''); } finally { prompt.close(); }
  if (confirmation !== identity) throw new Error('Xác nhận database không khớp. Không tạo thông báo.');

  const { default: prisma } = await import('../src/config/prisma.js');
  try {
    const account = await prisma.account.findUnique({
      where: { email: EMAIL },
      select: { id: true, email: true, role: true },
    });
    if (!account) throw new Error('Không tìm thấy tài khoản ' + EMAIL + '. Hãy provision tài khoản customer test trước.');
    if (account.role !== 'CUSTOMER') throw new Error('Tài khoản đích không có role CUSTOMER. Không thay đổi dữ liệu.');

    let createdCount = 0;
    for (const notification of DEMO_NOTIFICATIONS) {
      const result = await prisma.notification.createMany({
        data: [{
          ...notification,
          recipientAccountId: account.id,
          recipientRole: 'CUSTOMER',
        }],
        skipDuplicates: true,
      });
      createdCount += result.count;
    }
    console.log('Tài khoản: ' + account.email);
    console.log('Đã tạo: ' + createdCount + '/2 thông báo mẫu mới.');
    console.log('Thông báo trùng eventKey được bỏ qua; không tạo bản ghi trùng.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error('Không thể tạo thông báo mẫu:', error.message);
  process.exitCode = 1;
});
