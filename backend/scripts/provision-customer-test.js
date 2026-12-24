import bcrypt from 'bcrypt';
import { createInterface } from 'node:readline/promises';
import { registerSchema } from '../src/modules/auth/auth.validation.js';
import {
  DEVELOPMENT_DATABASE_IDENTITY,
  assertDevelopmentDatabaseUrl,
  assertDevelopmentProvisionAllowlist,
  loadDevelopmentEnvironment,
} from '../src/config/development-environment.js';

const CONFIRMATION_FLAG = '--confirm-customer-provision';
const EMAIL = 'customer.test@nnkb.test';
const BCRYPT_ROUNDS = 12;

function askVisible(question) {
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  return prompt.question(question).finally(() => prompt.close());
}

function askHidden(question) {
  const input = process.stdin;
  const output = process.stdout;
  if (!input.isTTY || typeof input.setRawMode !== 'function') {
    throw new Error('Cần chạy trong PowerShell/Terminal tương tác để nhập mật khẩu ẩn.');
  }
  const wasRaw = input.isRaw === true;
  input.setEncoding('utf8');
  input.setRawMode(true);
  input.resume();
  output.write(question);
  return new Promise((resolve, reject) => {
    let password = '';
    const finish = (error) => {
      input.off('data', onData);
      input.off('error', onError);
      try { input.setRawMode(wasRaw); } catch (restoreError) { error ||= restoreError; }
      input.pause();
      output.write('\n');
      if (error) { password = ''; reject(error); }
      else { resolve(password); password = ''; }
    };
    const onData = (chunk) => {
      for (const character of chunk) {
        if (character === '\u0003' || character === '\u0004') return finish(new Error('Đã hủy thao tác.'));
        if (character === '\r' || character === '\n') return finish();
        if (character === '\u007f' || character === '\b') password = Array.from(password).slice(0, -1).join('');
        else if (character.codePointAt(0) >= 0x20) password += character;
      }
    };
    const onError = (error) => finish(error);
    input.on('data', onData);
    input.once('error', onError);
  });
}

async function main() {
  if (process.argv.length !== 3 || process.argv[2] !== CONFIRMATION_FLAG) {
    throw new Error('Thiếu cờ xác nhận. Dùng: npm run provision:customer-test');
  }
  const identity = loadDevelopmentEnvironment();
  assertDevelopmentDatabaseUrl(process.env.DATABASE_URL);
  assertDevelopmentProvisionAllowlist(process.env.ADMIN_PROVISION_ALLOWED_DATABASES, identity);
  if (identity !== DEVELOPMENT_DATABASE_IDENTITY) throw new Error('Từ chối: chỉ cho phép database dev NNKB đã phê duyệt.');
  console.log('Database target: ' + identity);
  const confirmation = await askVisible('Nhập chính xác Database target để tiếp tục: ');
  if (confirmation !== identity) throw new Error('Xác nhận database không khớp. Không thay đổi tài khoản.');

  const password = await askHidden('Mật khẩu mới cho ' + EMAIL + ' (nhập ẩn): ');
  const passwordConfirmation = await askHidden('Nhập lại mật khẩu: ');
  if (password !== passwordConfirmation) throw new Error('Hai mật khẩu không khớp.');
  const parsed = registerSchema.safeParse({ fullName: 'Customer Test', email: EMAIL, password });
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((issue) => issue.message).join('; '));
  }

  const [{ default: prisma }, { revokeAccountSessions }] = await Promise.all([
    import('../src/config/prisma.js'),
    import('../src/modules/auth/session-revocation.service.js'),
  ]);
  try {
    const existing = await prisma.account.findUnique({ where: { email: EMAIL } });
    if (existing && existing.role !== 'CUSTOMER') {
      throw new Error('Email này đang thuộc tài khoản không phải CUSTOMER. Không thay đổi dữ liệu.');
    }
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const account = existing
      ? await prisma.account.update({
        where: { id: existing.id },
        data: { fullName: 'Customer Test', passwordHash, status: 'ACTIVE' },
        select: { id: true, email: true, role: true, status: true },
      })
      : await prisma.account.create({
        data: { fullName: 'Customer Test', email: EMAIL, passwordHash, role: 'CUSTOMER', status: 'ACTIVE' },
        select: { id: true, email: true, role: true, status: true },
      });
    if (existing) await revokeAccountSessions(account.id);
    console.log((existing ? 'Đã đặt lại mật khẩu' : 'Đã tạo tài khoản') + ' Customer test: ' + account.email);
    console.log('Role: ' + account.role + ' | Status: ' + account.status);
    console.log('Mật khẩu không được in ra màn hình hoặc lưu vào repository.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error('Không thể provision Customer test:', error.message);
  process.exitCode = 1;
});
