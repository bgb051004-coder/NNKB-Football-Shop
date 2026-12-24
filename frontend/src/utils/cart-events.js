export function emitCartUpdated() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('12sport:cart-updated'));
}
