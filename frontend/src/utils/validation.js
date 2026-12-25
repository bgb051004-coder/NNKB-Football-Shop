/** Quy tắc nhập liệu dùng chung cho form của khách, khớp với kiểm tra ở backend. Trả về câu lỗi hoặc chuỗi rỗng. */
export function phoneError(value, { required = false } = {}) {
  const phone = String(value || '').trim();
  if (!phone && !required) return '';
  return /^0\d{9}$/.test(phone) ? '' : 'Số điện thoại gồm đúng 10 chữ số và bắt đầu bằng 0.';
}

export function nameError(value) {
  const length = String(value || '').trim().length;
  return length >= 1 && length <= 100 ? '' : 'Họ và tên cần từ 1 đến 100 ký tự.';
}

export function requiredError(value, message) {
  return String(value || '').trim() ? '' : message;
}
