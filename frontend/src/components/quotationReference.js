export function isDirectQuotation(q) {
  return /^direct$/i.test(String(q.leadRef ?? '').trim()) ||
    /^direct(?:-|$)/i.test(String(q.quoteNumber ?? '').trim());
}

export function newDirectReference() {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return 'DIRECT-' + Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
}
