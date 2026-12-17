/**
 * Which Supabase keys may be in the app. Only the publishable key: a new-style `sb_publishable_...`
 * key, or an old-style JWT key whose role is `anon`. Everything else is refused, including a secret
 * key with quotes or other text around it. Secret keys bypass row level security.
 *
 * app.config.ts holds an exact copy of the block below (Expo's config loader can't import this
 * file); __tests__/app-config-test.ts fails if the two copies ever differ.
 */

// --- shared key rules: start ---
const PUBLISHABLE = /^sb_publishable_[A-Za-z0-9_-]+$/;
const JWT = /^[A-Za-z0-9_-]+=*\.([A-Za-z0-9_-]+=*)\.[A-Za-z0-9_-]+=*$/;
const JWT_ANYWHERE = /eyJ[A-Za-z0-9_-]*=*\.(eyJ[A-Za-z0-9_-]*=*)\.[A-Za-z0-9_-]*/g;

/** True only for a Supabase publishable key (surrounding whitespace is ignored). */
export function isPublishableSupabaseKey(key: string): boolean {
  const trimmed = key.trim();
  if (PUBLISHABLE.test(trimmed)) return true;
  const jwt = JWT.exec(trimmed);
  return jwt !== null && jwtRole(jwt[1]) === 'anon';
}

/** True if a secret Supabase key appears anywhere in `value`. For variables that are not the key. */
export function containsSecretSupabaseKey(value: string): boolean {
  if (/sb_secret_/i.test(value)) return true;
  for (const match of value.matchAll(JWT_ANYWHERE)) {
    if (jwtRole(match[1]) !== 'anon') return true;
  }
  return false;
}

function jwtRole(payload: string): unknown {
  try {
    return (JSON.parse(base64UrlDecode(payload)) as { role?: unknown }).role;
  } catch {
    return undefined;
  }
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function base64UrlDecode(input: string): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const char of input.replace(/=+$/, '')) {
    const index = ALPHABET.indexOf(char);
    if (index === -1) throw new Error('not base64url');
    value = (value << 6) | index;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out += String.fromCharCode((value >> bits) & 0xff);
    }
  }
  return out;
}
// --- shared key rules: end ---
