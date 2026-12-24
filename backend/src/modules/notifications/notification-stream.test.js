import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import { createNotificationStreamHub } from './notification-stream.js';

class FakeResponse extends EventEmitter {
  output = '';
  ended = false;
  writeHead(status, headers) { this.status = status; this.headers = headers; }
  write(chunk) { assert.equal(this.ended, false, 'write after end'); this.output += chunk; }
  end() { this.ended = true; }
}

function setup() {
  const timers = new Map();
  let nextTimer = 0;
  const hub = createNotificationStreamHub({
    setIntervalFn: (callback, delay) => { nextTimer += 1; timers.set(nextTimer, { callback, delay }); return nextTimer; },
    clearIntervalFn: (id) => timers.delete(id),
  });
  const connect = (accountId, isSessionActive = async () => true) => {
    const res = new FakeResponse();
    hub.open({ accountId, res, isSessionActive });
    return res;
  };
  return { hub, timers, connect };
}

const notification = { id: 'n1', recipientAccountId: 'a', recipientRole: 'CUSTOMER', type: 'ORDER_CREATED', title: 'T', content: 'line 1\nline 2', isRead: false, eventKey: 'internal' };

test('a stream receives only the notifications of its own account', () => {
  const { hub, connect } = setup();
  const [first, second, other] = [connect('a'), connect('a'), connect('b')];
  assert.equal(first.headers['Content-Type'], 'text/event-stream; charset=utf-8');
  hub.publish(notification);
  for (const res of [first, second]) {
    const event = res.output.split('\n\n').find((part) => part.includes('event: notification'));
    const data = JSON.parse(event.split('\n').find((line) => line.startsWith('data: ')).slice(6));
    assert.equal(data.content, 'line 1\nline 2');
    assert.equal('eventKey' in data, false);
    assert.equal('recipientAccountId' in data, false);
  }
  assert.doesNotMatch(other.output, /event: notification/);
});

test('a heartbeat is sent every 25 seconds and closes the stream when the session is gone', async () => {
  const { hub, timers, connect } = setup();
  let active = true;
  const res = connect('a', async () => active);
  const [timer] = timers.values();
  assert.equal(timer.delay, 25000);
  await timer.callback();
  assert.match(res.output, /: heartbeat/);
  active = false;
  await timer.callback();
  assert.equal(res.ended, true);
  assert.equal(timers.size, 0);
  assert.equal(hub.count('a'), 0);
});

test('closed connections are removed and their timers stopped', () => {
  const { hub, timers, connect } = setup();
  const res = connect('a');
  connect('a');
  res.emit('close');
  assert.equal(hub.count('a'), 1);
  assert.equal(timers.size, 1);
  hub.publish(notification);
  hub.closeAll();
  assert.equal(hub.count('a'), 0);
  assert.equal(timers.size, 0);
});

test('one account cannot open an unlimited number of streams', () => {
  const { hub, connect } = setup();
  for (let index = 0; index < 10; index += 1) connect('a');
  assert.throws(() => connect('a'), { status: 429, code: 'TOO_MANY_STREAMS' });
  assert.equal(hub.count('a'), 10);
  connect('b');
});
