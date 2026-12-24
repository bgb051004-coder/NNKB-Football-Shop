import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { notificationEvents } from '../src/modules/notifications/notification-events.service.js';
import { notificationStreams } from '../src/modules/notifications/notification-stream.js';
import { startHttpE2E } from './support/http-e2e.js';

const e2e = await startHttpE2E('notification-stream');
after(() => e2e.close());

async function openStream(session) {
  const controller = new AbortController();
  const response = await fetch(`${e2e.baseUrl}/api/v1/notifications/stream`, {
    headers: { Cookie: session.cookie }, signal: controller.signal,
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^text\/event-stream/);
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  async function waitFor(pattern) {
    while (!pattern.test(text)) {
      const { done, value } = await reader.read();
      if (done) throw new Error('Stream ended early.');
      text += decoder.decode(value, { stream: true });
    }
  }
  await waitFor(/: connected/);
  return { waitFor, text: () => text, close: () => controller.abort() };
}

test('notification stream delivers new notifications to their own account only', { timeout: 15000 }, async () => {
  assert.equal((await e2e.request(null, '/api/v1/notifications/stream')).status, 401);

  const customer = await e2e.createAccount();
  const other = await e2e.createAccount();
  const admin = await e2e.createAccount('ADMIN');
  const customerStream = await openStream(await e2e.createSession(customer.id));
  const otherStream = await openStream(await e2e.createSession(other.id));
  const adminStream = await openStream(await e2e.createSession(admin.id));

  const send = (accountId, title, eventKey) => notificationEvents.createCustomerNotification({
    accountId, type: 'ORDER_CREATED', title, content: 'Nội dung', eventKey: `${eventKey}:${e2e.suffix}`,
  });
  await send(customer.id, 'Đơn của khách thứ nhất', 'first');
  await send(customer.id, 'Trùng sự kiện', 'first');
  await send(other.id, 'Đơn của khách thứ hai', 'second');
  await customerStream.waitFor(/khách thứ nhất/);
  await otherStream.waitFor(/khách thứ hai/);
  assert.doesNotMatch(customerStream.text(), /khách thứ hai|Trùng sự kiện/);
  assert.doesNotMatch(otherStream.text(), /khách thứ nhất/);

  assert.doesNotMatch(adminStream.text(), /event: notification/);
  customerStream.close();
  for (let attempt = 0; attempt < 50 && notificationStreams.count(customer.id) > 0; attempt += 1) {
    await new Promise((resolve) => { setTimeout(resolve, 20); });
  }
  assert.equal(notificationStreams.count(customer.id), 0);
  otherStream.close();
  adminStream.close();
});
