import { EventEmitter } from 'node:events';

// In-process only: listeners see notifications created by this backend instance.
const bus = new EventEmitter();

export function publishNotificationCreated(notification) {
  bus.emit('created', notification);
}

export function onNotificationCreated(listener) {
  bus.on('created', listener);
  return () => bus.off('created', listener);
}
