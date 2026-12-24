const LOCAL_PHONE_PATTERN = /^0\d{9}$/;

// Returns the 10-digit local form (0xxxxxxxxx) or null when the input is not a
// Vietnamese phone number. A "+" in an unencoded query string arrives as a
// space, so "84xxxxxxxxx" is accepted as well as "+84xxxxxxxxx".
export function normalizePhone(value) {
  if (typeof value !== 'string') return null;

  const compact = value.replace(/[\s.()-]/g, '');
  const local = compact.replace(/^(?:\+84|84(?=\d{9}$))/, '0');

  return LOCAL_PHONE_PATTERN.test(local) ? local : null;
}

export function maskPhone(value) {
  const digits = String(value ?? '');
  if (digits.length < 7) return '*'.repeat(digits.length);
  return `${digits.slice(0, 3)}${'*'.repeat(digits.length - 6)}${digits.slice(-3)}`;
}
