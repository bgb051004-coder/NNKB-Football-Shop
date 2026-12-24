import assert from 'node:assert/strict';
import test from 'node:test';
import { getMailConfig } from '../config/mail.js';
import { createMailer } from './mailer.service.js';

function fakeLibrary() {
  const calls = { transports: [], accounts: 0, sent: [] };
  return {
    calls,
    createTransport(options) {
      calls.transports.push(options);
      return { sendMail: async (message) => { calls.sent.push(message); return { response: 'ok' }; } };
    },
    async createTestAccount() {
      calls.accounts += 1;
      return { user: 'dev@ethereal.test', pass: 'throwaway-pass', smtp: { host: 'smtp.ethereal.test', port: 587, secure: false } };
    },
    getTestMessageUrl: () => 'https://ethereal.test/message/1',
  };
}
const message = { to: 'customer@example.test', subject: 'S', text: 'T' };

test('mail settings need a host and a sender', () => {
  assert.equal(getMailConfig({}), null);
  assert.equal(getMailConfig({ SMTP_HOST: 'smtp.example.test' }), null);
  assert.equal(getMailConfig({ SMTP_HOST: 'h', MAIL_FROM: 'a@example.test', SMTP_PORT: 'abc' }), null);
  assert.deepEqual(getMailConfig({ SMTP_HOST: 'h', MAIL_FROM: 'a@example.test' }).transport, { host: 'h', port: 587, secure: false });
  assert.equal(getMailConfig({ SMTP_HOST: 'h', MAIL_FROM: 'a@example.test', SMTP_PORT: '465' }).transport.secure, true);
});

test('configured SMTP is used once and never creates a test account', async () => {
  const library = fakeLibrary();
  const mailer = createMailer({ library, readConfig: () => ({ from: 'shop@example.test', transport: { host: 'h', port: 587 } }) });
  await mailer.send(message);
  await mailer.send(message);
  assert.equal(library.calls.accounts, 0);
  assert.equal(library.calls.transports.length, 1);
  assert.equal(library.calls.sent[0].from, 'shop@example.test');
});

test('development without SMTP logs a preview link and no credentials', async () => {
  const library = fakeLibrary();
  const logs = [];
  const mailer = createMailer({ library, readConfig: () => null, isProduction: () => false, logger: { log: (line) => logs.push(line) } });
  await Promise.all([mailer.send(message), mailer.send(message)]);
  assert.equal(library.calls.accounts, 1);
  assert.match(logs[0], /https:\/\/ethereal\.test\/message\/1/);
  assert.doesNotMatch(logs.join(), /throwaway-pass|customer@example\.test/);
});

test('production without SMTP skips sending', async () => {
  const library = fakeLibrary();
  const warnings = [];
  const mailer = createMailer({ library, readConfig: () => null, isProduction: () => true, logger: { warn: (line) => warnings.push(line) } });
  assert.deepEqual(await mailer.send(message), { sent: false });
  await mailer.send(message);
  assert.equal(library.calls.accounts, 0);
  assert.equal(warnings.length, 1);
});

test('a failed connection is retried on the next email', async () => {
  const library = fakeLibrary();
  const original = library.createTestAccount;
  library.createTestAccount = async () => { throw new Error('offline'); };
  const mailer = createMailer({ library, readConfig: () => null, isProduction: () => false, logger: { log() {} } });
  await assert.rejects(mailer.send(message), /offline/);
  library.createTestAccount = original;
  assert.deepEqual(await mailer.send(message), { sent: true });
});
