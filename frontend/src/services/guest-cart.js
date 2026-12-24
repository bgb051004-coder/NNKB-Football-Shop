const STORAGE_KEY = '12sport.guest-cart.v1';

function createSyncKey() {
  if (globalThis.crypto?.randomUUID) return 'guest-cart-' + globalThis.crypto.randomUUID();
  return 'guest-cart-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
}

function readStoredCart() {
  let raw;
  try { raw = window.localStorage.getItem(STORAGE_KEY); }
  catch { throw new Error('Trình duyệt không cho phép truy cập bộ nhớ giỏ hàng. Hãy bật Local Storage rồi thử lại.'); }
  if (!raw) return { items: [], syncKey: null };
  try { const value = JSON.parse(raw); if (!value || !Array.isArray(value.items)) throw new Error('invalid'); return { items: value.items, syncKey: value.syncKey || null }; }
  catch { throw new Error('Dữ liệu giỏ hàng tạm bị lỗi. Không thể tự ý ghi đè dữ liệu; hãy kiểm tra bộ nhớ trình duyệt.'); }
}

export function getGuestCartSnapshot(source) {
  const stored = source || readStoredCart();
  const items = stored.items.map((item) => {
    const quantity = Number(item.quantity) || 1;
    const unitPrice = Number(item.unitPrice) || 0;
    const stockQuantity = item.stockQuantity === null || item.stockQuantity === undefined || !Number.isFinite(Number(item.stockQuantity)) ? null : Number(item.stockQuantity);
    let warningMessage = item.warningMessage || '';
    let canCheckout = item.productStatus !== 'INACTIVE' && item.variantStatus !== 'INACTIVE';
    if (!canCheckout && !warningMessage) warningMessage = 'Sản phẩm hoặc kích cỡ hiện không còn kinh doanh.';
    if (stockQuantity !== null && quantity > stockQuantity) { canCheckout = false; warningMessage = 'Số lượng đã chọn vượt quá tồn kho hiện tại. Giỏ hàng vẫn giữ nguyên số lượng.'; }
    return { ...item, quantity, unitPrice, lineTotal: unitPrice * quantity, canCheckout, warningMessage };
  });
  return { items, subtotal: items.reduce((sum, item) => sum + item.lineTotal, 0), warnings: items.filter((item) => !item.canCheckout) };
}

function writeStoredCart(items) {
  const syncKey = createSyncKey();
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, syncKey, items })); }
  catch { throw new Error('Không thể lưu giỏ hàng vào trình duyệt. Hãy kiểm tra dung lượng hoặc quyền Local Storage.'); }
  return getGuestCartSnapshot({ items, syncKey });
}

export function readGuestCart() { return readStoredCart(); }

export function addGuestCartItem(item) {
  const current = readStoredCart();
  const index = current.items.findIndex((entry) => entry.variantId === item.variantId);
  let items;
  if (index >= 0) {
    const nextQuantity = Number(current.items[index].quantity || 0) + Number(item.quantity || 1);
    if (nextQuantity > 99) throw new Error('Mỗi kích cỡ chỉ có thể thêm tối đa 99 sản phẩm vào giỏ hàng.');
    items = current.items.map((entry, i) => i === index ? { ...entry, quantity: nextQuantity } : entry);
  } else {
    if (current.items.length >= 100) throw new Error('Giỏ hàng tạm đã đạt giới hạn 100 kích cỡ sản phẩm.');
    items = [...current.items, { ...item, quantity: Number(item.quantity || 1) }];
  }
  return writeStoredCart(items);
}

export function updateGuestCartItem(variantId, quantity) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) throw new Error('Số lượng phải từ 1 đến 99.');
  const current = readStoredCart();
  return writeStoredCart(current.items.map((item) => item.variantId === variantId ? { ...item, quantity } : item));
}

export function removeGuestCartItem(variantId) {
  const current = readStoredCart();
  return writeStoredCart(current.items.filter((item) => item.variantId !== variantId));
}

export function clearGuestCart() {
  try { window.localStorage.removeItem(STORAGE_KEY); }
  catch { throw new Error('Không thể xóa giỏ hàng tạm khỏi bộ nhớ trình duyệt.'); }
  return { items: [], subtotal: 0, warnings: [] };
}