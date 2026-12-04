const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const PLACEHOLDER_CODES = new Set([
  '',
  'COMPARTIDA',
  'COMPARTIDA-2026',
  'COMPARTIDA-GASTOAR',
  'PAREJA-2026',
  'PAIR-2026',
]);

export function normalizeAccountCode(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .trim()
    .toUpperCase()
    .replace(/^(PAREJA|PAIR)-/, 'COMPARTIDA-');
}

export function isPlaceholderAccountCode(raw?: string | null, email?: string | null): boolean {
  const clean = normalizeAccountCode(raw);
  if (!clean) return true;
  if (clean === 'COMPARTIDA-2026' && email?.trim().toLowerCase() === 'sol.martinez@gastoar.com') {
    return false;
  }
  return PLACEHOLDER_CODES.has(clean);
}

export function generateUniqueLocalCode(prefix = 'COMPARTIDA'): string {
  const cleanPrefix = prefix.trim().toUpperCase() || 'COMPARTIDA';
  let suffix = '';
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(6);
      crypto.getRandomValues(bytes);
      for (let i = 0; i < 6; i++) {
        suffix += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
      }
      return `${cleanPrefix}-${suffix}`;
    }
  } catch {
    // Fallback below if Web Crypto is unavailable
  }

  const timeMix = Date.now().toString(36).toUpperCase().slice(-3);
  while (suffix.length < 3) {
    suffix += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return `${cleanPrefix}-${suffix}${timeMix}`;
}

export async function requestUniqueAccountCode(): Promise<string> {
  try {
    const res = await fetch('/api/couple/generate-code');
    if (res.ok) {
      const ct = res.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        const json = await res.json();
        if (json?.success && typeof json.accountCode === 'string' && json.accountCode.trim()) {
          return normalizeAccountCode(json.accountCode);
        }
      }
    }
  } catch {
    // Fallback cleanly to high-entropy client generator
  }
  return generateUniqueLocalCode('COMPARTIDA');
}
