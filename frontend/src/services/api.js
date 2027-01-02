const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/$/, '');

let csrfToken = null;
let csrfRefreshPromise = null;

async function request(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const isFormData = options.body instanceof FormData;

  if (options.body && !isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (options.csrf) {
    if (!csrfToken) await refreshCsrfToken();
    headers.set('X-CSRF-Token', csrfToken);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (response.status === 204) return null;

  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success === false) {
    const error = new Error(payload?.error?.message || payload?.message || 'Không thể xử lý yêu cầu.');
    error.status = response.status;
    error.code = payload?.error?.code;
    error.details = payload?.error?.details || [];
    throw error;
  }

  return payload?.data ?? payload;
}

export async function refreshCsrfToken() {
  if (!csrfRefreshPromise) {
    csrfRefreshPromise = request('/v1/auth/csrf')
      .then((payload) => { if (!payload?.csrfToken) throw new Error('Không thể khởi tạo mã bảo vệ CSRF.'); csrfToken = payload.csrfToken; return csrfToken; })
      .finally(() => { csrfRefreshPromise = null; });
  }
  return csrfRefreshPromise;
}

export async function getCurrentAccount() {
  const payload = await request('/v1/auth/me');
  return payload.account;
}

export async function registerCustomer(details) {
  await refreshCsrfToken();
  const payload = await request('/v1/auth/register', {
    method: 'POST',
    csrf: true,
    body: JSON.stringify(details),
  });
  return payload.account;
}

export async function login(credentials) {
  await refreshCsrfToken();
  const payload = await request('/v1/auth/login', {
    method: 'POST',
    csrf: true,
    body: JSON.stringify(credentials),
  });
  return payload.account;
}

export async function logout() {
  try {
    await request('/v1/auth/logout', { method: 'POST', csrf: true });
  } finally {
    csrfToken = null;
    csrfRefreshPromise = null;
  }
}


export async function searchPublicProductsByImage(file) {
  const formData = new FormData();
  formData.append('image', file);
  return request('/v1/ai/visual-search', { method: 'POST', body: formData });
}

export async function listPublicProducts(params = {}, { signal } = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  });
  return request('/v1/products?' + query.toString(), { signal });
}

export async function getPublicProductById(productId, { signal } = {}) {
  return request('/v1/products/' + encodeURIComponent(productId), { signal });
}

export async function getPublicProductTryOnAssets(productId, { signal } = {}) {
  const payload = await request('/v1/products/' + encodeURIComponent(productId) + '/try-on-assets', { signal });
  return payload.items || [];
}

export async function listAdminTryOnAssets(params = {}, { signal } = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  });
  return request('/v1/admin/try-on-assets?' + query.toString(), { signal });
}

export async function getAdminProductTryOnAssets(productId, { signal } = {}) {
  const payload = await request('/v1/admin/products/' + encodeURIComponent(productId) + '/try-on-assets', { signal });
  return payload.items || [];
}

export async function replaceAdminProductTryOnAssets(productId, assets) {
  const payload = await request('/v1/admin/products/' + encodeURIComponent(productId) + '/try-on-assets', {
    method: 'PUT',
    csrf: true,
    body: JSON.stringify({ assets }),
  });
  return payload.items || [];
}

export async function addCustomerCartItem(variantId, quantity) {
  return request('/v1/cart/items', {
    method: 'POST',
    csrf: true,
    body: JSON.stringify({ variantId, quantity }),
  });
}

export async function syncCustomerCart(items, idempotencyKey) {
  return request('/v1/cart/sync', {
    method: 'POST',
    csrf: true,
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ items }),
  });
}

export async function getCustomerCart({ signal } = {}) {
  return request('/v1/cart', { signal });
}

export async function getPublicCheckoutConfig({ signal } = {}) {
  return request('/v1/checkout/config', { signal });
}

export async function validateCustomerCoupon(code, cartItemIds) {
  return request('/v1/coupons/validate', { method: 'POST', csrf: true, body: JSON.stringify({ code, ...(Array.isArray(cartItemIds) ? { cartItemIds } : {}) }) });
}

export async function reportCustomerBankTransfer(orderId) {
  return request('/v1/orders/' + encodeURIComponent(orderId) + '/report-transfer', {
    method: 'POST',
    csrf: true,
  });
}

export async function createCustomerOrder(body, idempotencyKey) {
  return request('/v1/orders', {
    method: 'POST',
    csrf: true,
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(body),
  });
}

export async function updateCustomerCartItem(cartItemId, quantity) {
  return request('/v1/cart/items/' + encodeURIComponent(cartItemId), {
    method: 'PATCH',
    csrf: true,
    body: JSON.stringify({ quantity }),
  });
}

export async function deleteCustomerCartItem(cartItemId) {
  return request('/v1/cart/items/' + encodeURIComponent(cartItemId), { method: 'DELETE', csrf: true });
}

export async function clearCustomerCart() {
  return request('/v1/cart', { method: 'DELETE', csrf: true });
}

export async function listCustomerNotifications(params = {}, { signal } = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  });
  return request('/v1/customers/me/notifications?' + query.toString(), { signal });
}
export async function markCustomerNotificationRead(notificationId) {
  return request('/v1/customers/me/notifications/' + encodeURIComponent(notificationId) + '/read', { method: 'PATCH', csrf: true });
}
export async function markCustomerNotificationsRead() {
  return request('/v1/customers/me/notifications/read-all', { method: 'PATCH', csrf: true });
}

export async function listAdminNotifications(params = {}, { signal } = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  });
  const suffix = query.toString();
  return request('/v1/admin/notifications' + (suffix ? '?' + suffix : ''), { signal });
}
export async function getAdminNotification(notificationId) {
  return request('/v1/admin/notifications/' + encodeURIComponent(notificationId));
}
export async function markAdminNotificationRead(notificationId) {
  return request('/v1/admin/notifications/' + encodeURIComponent(notificationId) + '/read', { method: 'PATCH', csrf: true });
}
export async function markAdminNotificationsRead() {
  return request('/v1/admin/notifications/read-all', { method: 'PATCH', csrf: true });
}
export async function deleteAdminNotification(notificationId) {
  return request('/v1/admin/notifications/' + encodeURIComponent(notificationId), { method: 'DELETE', csrf: true });
}
export async function bulkDeleteAdminNotifications(notificationIds) {
  return request('/v1/admin/notifications/bulk-delete', { method: 'POST', csrf: true, body: JSON.stringify({ notificationIds }) });
}

export async function getCustomerProfile({ signal } = {}) { return request('/v1/customers/me', { signal }); }
export async function updateCustomerProfile(body) { return request('/v1/customers/me', { method: 'PATCH', csrf: true, body: JSON.stringify(body) }); }
export async function listCustomerAddresses({ signal } = {}) { return request('/v1/customers/me/addresses', { signal }); }
export async function createCustomerAddress(body) { return request('/v1/customers/me/addresses', { method: 'POST', csrf: true, body: JSON.stringify(body) }); }
export async function updateCustomerAddress(addressId, body) { return request('/v1/customers/me/addresses/' + encodeURIComponent(addressId), { method: 'PATCH', csrf: true, body: JSON.stringify(body) }); }
export async function deleteCustomerAddress(addressId) { return request('/v1/customers/me/addresses/' + encodeURIComponent(addressId), { method: 'DELETE', csrf: true }); }
export async function listCustomerOrders(params = {}, { signal } = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => { if (value !== undefined && value !== null && value !== '') query.set(key, String(value)); });
  return request('/v1/orders?' + query.toString(), { signal });
}
export async function getCustomerOrder(orderId, { signal } = {}) { return request('/v1/orders/' + encodeURIComponent(orderId), { signal }); }
export async function getCustomerOrderStatusHistory(orderId, { signal } = {}) { return request('/v1/orders/' + encodeURIComponent(orderId) + '/status-history', { signal }); }
export async function cancelCustomerOrder(orderId, reason) {
  return request('/v1/orders/' + encodeURIComponent(orderId) + '/cancel', { method: 'POST', csrf: true, body: JSON.stringify({ reason }) });
}

export async function listPublicCatalog(entity, { signal } = {}) {
  const allowed = new Set(['categories', 'teams', 'seasons']);
  if (!allowed.has(entity)) throw new Error('Danh mục không hợp lệ.');
  return request('/v1/' + entity, { signal });
}

export async function listAdminProducts(params, { signal } = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  });
  return request(`/v1/admin/products?${query.toString()}`, { signal });
}



export async function listAdminCatalog(entity, params = {}, { signal } = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  });
  return request(`/v1/admin/${entity}?${query.toString()}`, { signal });
}

export async function createAdminCatalogEntry(entity, body) {
  return request(`/v1/admin/${entity}`, { method: 'POST', csrf: true, body: JSON.stringify(body) });
}

export async function updateAdminCatalogEntry(entity, id, body) {
  return request(`/v1/admin/${entity}/${id}`, { method: 'PATCH', csrf: true, body: JSON.stringify(body) });
}

export async function updateAdminCatalogStatus(entity, id, status) {
  return request(`/v1/admin/${entity}/${id}/status`, { method: 'PATCH', csrf: true, body: JSON.stringify({ status }) });
}


export async function listAdminInventory(params = {}, { signal } = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  });
  return request(`/v1/admin/inventory?${query.toString()}`, { signal });
}

export async function listAdminInventoryAdjustments(params = {}, { signal } = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  });
  return request(`/v1/admin/inventory/adjustments?${query.toString()}`, { signal });
}

export async function adjustAdminVariantStock(productId, variantId, stockQuantity) {
  return request(`/v1/admin/products/${productId}/variants/${variantId}/stock`, {
    method: 'PATCH',
    csrf: true,
    body: JSON.stringify({ stockQuantity }),
  });
}


export async function listAdminOrders(params = {}, { signal } = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key,value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key,String(value));
  });
  return request('/v1/admin/orders?' + query.toString(), { signal });
}
export async function getAdminOrder(orderId) {
  return request('/v1/admin/orders/' + orderId);
}
export async function performAdminOrderAction(orderId, action, body) {
  return request('/v1/admin/orders/' + orderId + '/' + action, {
    method: 'POST', csrf: true, ...(body ? { body: JSON.stringify(body) } : {}),
  });
}


export async function listAdminCustomers(params = {}, { signal } = {}) {
 const q=new URLSearchParams();Object.entries(params).forEach(([k,v])=>{if(v!==undefined&&v!==null&&v!=='')q.set(k,String(v));});
 return request('/v1/admin/customers?'+q.toString(),{signal});
}
export async function getAdminCustomer(id){return request('/v1/admin/customers/'+id);}
export async function listAdminCustomerOrders(id,params={}, {signal}={}) {
 const q=new URLSearchParams();Object.entries(params).forEach(([k,v])=>{if(v!==undefined&&v!==null&&v!=='')q.set(k,String(v));});
 return request('/v1/admin/customers/'+id+'/orders?'+q.toString(),{signal});
}
export async function updateAdminCustomerStatus(id,status,reason){
 return request('/v1/admin/customers/'+id+'/status',{method:'PATCH',csrf:true,body:JSON.stringify({status,...(reason?{reason}:{})})});
}

export async function getAdminDashboard(params = {}, { signal } = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  });
  return request(`/v1/admin/dashboard?${query.toString()}`, { signal });
}

export async function listAdminCoupons(params = {}, { signal } = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  });
  return request('/v1/admin/coupons?' + query.toString(), { signal });
}
export async function getAdminCoupon(id) {
  return request('/v1/admin/coupons/' + id);
}
export async function createAdminCoupon(body) {
  return request('/v1/admin/coupons', { method: 'POST', csrf: true, body: JSON.stringify(body) });
}
export async function updateAdminCoupon(id, body) {
  return request('/v1/admin/coupons/' + id, { method: 'PATCH', csrf: true, body: JSON.stringify(body) });
}
export async function updateAdminCouponStatus(id, status) {
  return request('/v1/admin/coupons/' + id + '/status', { method: 'PATCH', csrf: true, body: JSON.stringify({ status }) });
}

export async function listAdminAuditLogs(params = {}, { signal } = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  });
  return request('/v1/admin/audit-logs?' + query.toString(), { signal });
}
export async function getAdminAuditLog(id) {
  return request('/v1/admin/audit-logs/' + id);
}
export async function exportAdminAuditLogs(params = {}, format = 'xlsx') {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  });
  query.set('format', format);
  const response = await fetch(API_BASE_URL + '/v1/admin/audit-logs/export?' + query.toString(), { credentials: 'include' });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.error?.message || 'Không thể xuất nhật ký hoạt động.');
  }
  const disposition = response.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="([^"]+)"/i);
  return { blob: await response.blob(), filename: match?.[1] || 'admin-audit-log.xlsx' };
}

export async function getAdminSettings({ signal } = {}) {
  return request('/v1/admin/settings', { signal });
}
export async function updateAdminSettings(body) {
  return request('/v1/admin/settings', { method: 'PATCH', csrf: true, body: JSON.stringify(body) });
}
export async function clearAdminShippingFee() {
  return request('/v1/admin/settings/shipping-fee', { method: 'DELETE', csrf: true });
}

export async function getAdminProduct(id) {
  return request('/v1/admin/products/' + id);
}
export async function createAdminProduct(formData) {
  return request('/v1/admin/products', { method: 'POST', csrf: true, body: formData });
}
export async function updateAdminProduct(id, body) {
  return request('/v1/admin/products/' + id, { method: 'PATCH', csrf: true, body });
}
export async function updateAdminProductStatus(id, status) {
  return request('/v1/admin/products/' + id + '/status', { method: 'PATCH', csrf: true, body: JSON.stringify({ status }) });
}
export async function updateAdminVariantStatus(productId, variantId, status) {
  return request('/v1/admin/products/' + productId + '/variants/' + variantId + '/status', { method: 'PATCH', csrf: true, body: JSON.stringify({ status }) });
}
export async function createAdminVariant(productId, size) {
  return request('/v1/admin/products/' + productId + '/variants', { method: 'POST', csrf: true, body: JSON.stringify({ size }) });
}
export async function deleteAdminVariant(productId, variantId) {
  return request('/v1/admin/products/' + productId + '/variants/' + variantId, { method: 'DELETE', csrf: true });
}
export async function copyAdminProduct(id) {
  return request('/v1/admin/products/' + id + '/copy', { method: 'POST', csrf: true });
}
export async function bulkCopyAdminProducts(productIds) {
  return request('/v1/admin/products/bulk-copy', { method: 'POST', csrf: true, body: JSON.stringify({ productIds }) });
}
export async function bulkDeleteAdminProducts(productIds) {
  return request('/v1/admin/products/bulk-delete', { method: 'POST', csrf: true, body: JSON.stringify({ productIds }) });
}
export async function getAdminProductImageHistory(productId, imageId, params = {}, { signal } = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  });
  return request('/v1/admin/products/' + productId + '/images/' + imageId + '/embedding-history?' + query.toString(), { signal });
}
export async function retryAdminProductImageEmbedding(productId, imageId) {
  return request('/v1/admin/products/' + productId + '/images/' + imageId + '/embedding-retry', { method: 'POST', csrf: true });
}
export async function importAdminProducts(formData) {
  return request('/v1/admin/products/import', { method: 'POST', csrf: true, body: formData });
}
export async function exportAdminProducts(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  });
  const response = await fetch(API_BASE_URL + '/v1/admin/products/export?' + query.toString(), { credentials: 'include' });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.error?.message || 'Không thể xuất danh sách sản phẩm.');
  }
  const disposition = response.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="([^"]+)"/i);
  return { blob: await response.blob(), filename: match?.[1] || 'products.xlsx' };
}
export function resolveApiAssetUrl(path) {
  return new URL(path, API_BASE_URL).toString();
}
