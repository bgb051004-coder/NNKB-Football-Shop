import { AppError } from '../../utils/app-error.js';
import { onNotificationCreated } from './notification-bus.js';

const HEARTBEAT_MS = 25 * 1000;
const RECONNECT_MS = 5 * 1000;
const MAX_STREAMS_PER_ACCOUNT = 10;

function toPublicNotification(notification) {
  const {
    id, type, title, content, isRead, relatedEntityType, relatedEntityId, createdAt, readAt,
  } = notification;
  return { id, type, title, content, isRead, relatedEntityType, relatedEntityId, createdAt, readAt };
}

// Server-Sent Events connections grouped by account.
export function createNotificationStreamHub({
  setIntervalFn = setInterval,
  clearIntervalFn = clearInterval,
} = {}) {
  const streamsByAccount = new Map();

  // isSessionActive is checked on every heartbeat, so a stream does not outlive
  // a logout, a revoked session or a locked account.
  function open({ accountId, res, isSessionActive }) {
    const streams = streamsByAccount.get(accountId) ?? new Set();
    if (streams.size >= MAX_STREAMS_PER_ACCOUNT) {
      throw new AppError(429, 'TOO_MANY_STREAMS', 'Too many open notification streams for this account.');
    }

    let timer = null;
    const stream = {
      send(notification) {
        res.write(`id: ${notification.id}\nevent: notification\ndata: ${JSON.stringify(toPublicNotification(notification))}\n\n`);
      },
      close() {
        if (!streams.delete(stream)) return;
        clearIntervalFn(timer);
        if (streams.size === 0) streamsByAccount.delete(accountId);
        res.end();
      },
    };

    streams.add(stream);
    streamsByAccount.set(accountId, streams);
    res.on('close', stream.close);
    res.on('error', stream.close);

    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write(`retry: ${RECONNECT_MS}\n: connected\n\n`);

    timer = setIntervalFn(async () => {
      const active = await isSessionActive().catch(() => false);
      if (!streams.has(stream)) return;
      if (active) res.write(': heartbeat\n\n');
      else stream.close();
    }, HEARTBEAT_MS);
    timer?.unref?.();
  }

  function publish(notification) {
    for (const stream of streamsByAccount.get(notification.recipientAccountId) ?? []) {
      stream.send(notification);
    }
  }

  function closeAll() {
    for (const streams of [...streamsByAccount.values()]) {
      for (const stream of [...streams]) stream.close();
    }
  }

  function count(accountId) {
    return streamsByAccount.get(accountId)?.size ?? 0;
  }

  return { open, publish, closeAll, count };
}

export const notificationStreams = createNotificationStreamHub();
onNotificationCreated(notificationStreams.publish);
