export function formatCompactNumber(value) {
  return new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 }).format(Number(value || 0));
}

export function formatPrice(value) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(Number(value || 0));
}

export const VND_INPUT_STEP = 1000;

export function isValidVndAmount(value) {
  const amount = Number(value);
  return Number.isSafeInteger(amount) && amount >= 0 && amount % VND_INPUT_STEP === 0;
}

export function formatDate(value) {
  return value ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value)) : '—';
}

export const SHIRT_TYPE_LABELS = { HOME: 'Sân nhà', AWAY: 'Sân khách', THIRD: 'Áo thứ ba', GOALKEEPER: 'Thủ môn', TRAINING: 'Tập luyện' };

/** Ngày từ ô chọn ngày (YYYY-MM-DD) thành mốc đầu và cuối ngày theo giờ của máy đang dùng. */
export function startOfDayIso(day) {
  return day ? new Date(day + 'T00:00:00').toISOString() : '';
}

export function endOfDayIso(day) {
  return day ? new Date(day + 'T23:59:59.999').toISOString() : '';
}
