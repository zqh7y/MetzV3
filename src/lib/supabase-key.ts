/**
 * True if `key` is a Supabase key that must never ship in the app: a new-style secret key
 * (`sb_secret_...`) or an old-style JWT key whose role is anything other than `anon`
 * (for example `service_role`). Those keys bypass row level security.
 */
export function isSecretSupabaseKey(key: string): boolean {
  const trimmed = key.trim();
  if (trimmed.startsWith('sb_secret_')) return true;
  if (trimmed.startsWith('sb_publishable_')) return false;

  const parts = trimmed.split('.');
  if (parts.length !== 3) return false;
  try {
    const payload = JSON.parse(base64UrlDecode(parts[1])) as { role?: unknown };
    return payload.role !== 'anon';
  } catch {
    // Three dot-separated parts that don't decode: not a key we know. Treat it as unsafe.
    return true;
  }
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function base64UrlDecode(input: string): string {
  const clean = input.replace(/=+$/, '');
  let bits = 0;
  let value = 0;
  let out = '';
  for (const char of clean) {
    const index = ALPHABET.indexOf(char === '+' ? '-' : char === '/' ? '_' : char);
    if (index === -1) throw new Error('not base64');
    value = (value << 6) | index;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out += String.fromCharCode((value >> bits) & 0xff);
    }
  }
  return out;
}
