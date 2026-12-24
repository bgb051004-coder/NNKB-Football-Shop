import assert from 'node:assert/strict';
import test from 'node:test';
import { createBankTransferExpiryJob } from './bank-transfer-expiry.job.js';

const silentLogger = { error() {} };

test('expiry job cancels overdue orders one by one and uses a 30-minute cutoff', async () => {
  const queue = [{ id: 'a' }, { id: 'b' }];
  const cutoffs = [];
  const events = [];
  const job = createBankTransferExpiryJob({
    now: () => Date.parse('2026-12-24T10:30:00.000Z'),
    cancelNext: async ({ cutoff }) => { cutoffs.push(cutoff.toISOString()); return queue.shift() ?? null; },
    writeEvents: async (order) => { events.push(order.id); },
  });
  assert.equal(await job.runNow(), 2);
  assert.deepEqual(events, ['a', 'b']);
  assert.deepEqual(new Set(cutoffs), new Set(['2026-12-24T10:00:00.000Z']));
});

test('expiry job skips an order that keeps failing and still handles the others', async () => {
  const seen = [];
  const job = createBankTransferExpiryJob({
    logger: silentLogger,
    writeEvents: async () => {},
    cancelNext: async ({ skippedIds, onSelected }) => {
      const id = ['broken', 'good'].find((item) => !skippedIds.includes(item) && !seen.includes(item));
      if (!id) return null;
      onSelected(id);
      if (id === 'broken') throw new Error('no items');
      seen.push(id);
      return { id };
    },
  });
  assert.equal(await job.runNow(), 1);
});

test('expiry job stops when the database is unavailable and does not overlap itself', async () => {
  let calls = 0;
  const failing = createBankTransferExpiryJob({
    logger: silentLogger,
    cancelNext: async () => { calls += 1; throw new Error('connection lost'); },
  });
  assert.equal(await failing.runNow(), 0);
  assert.equal(calls, 1);

  let release;
  let active = 0;
  const slow = createBankTransferExpiryJob({
    cancelNext: () => { active += 1; return new Promise((resolve) => { release = () => resolve(null); }); },
  });
  const first = slow.runNow();
  assert.equal(await slow.runNow(), 0);
  assert.equal(active, 1);
  release();
  await first;
});
