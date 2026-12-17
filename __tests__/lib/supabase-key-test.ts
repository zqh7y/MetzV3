import { containsSecretSupabaseKey, isPublishableSupabaseKey } from '../../src/lib/supabase-key';

const part = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (payload: object) => `${part({ alg: 'HS256', typ: 'JWT' })}.${part(payload)}.signature`;
const ANON = jwt({ iss: 'supabase', role: 'anon' });
const SERVICE_ROLE = jwt({ iss: 'supabase', role: 'service_role' });

describe('isPublishableSupabaseKey', () => {
  test('allows publishable keys', () => {
    expect(isPublishableSupabaseKey('sb_publishable_abc123')).toBe(true);
    expect(isPublishableSupabaseKey('  sb_publishable_abc123\n')).toBe(true);
    expect(isPublishableSupabaseKey(ANON)).toBe(true);
    // A payload with base64url characters, and padding.
    const padded = jwt({ role: 'anon', note: '>>>???~~~' }).replace(
      /\.([^.]+)\./,
      (_, p) => `.${p}==.`,
    );
    expect(isPublishableSupabaseKey(padded)).toBe(true);
  });

  test('refuses secret keys', () => {
    expect(isPublishableSupabaseKey('sb_secret_abc123')).toBe(false);
    expect(isPublishableSupabaseKey(SERVICE_ROLE)).toBe(false);
    expect(isPublishableSupabaseKey(jwt({ role: 'authenticated' }))).toBe(false);
    expect(isPublishableSupabaseKey(jwt({ iss: 'supabase' }))).toBe(false);
  });

  test('refuses a key with anything around it, even quotes', () => {
    for (const wrapped of [
      '"sb_secret_abc"',
      "'sb_secret_abc'",
      'Bearer sb_secret_abc',
      '"sb_publishable_abc"',
      'sb_publishable_abc sb_secret_abc',
      `"${SERVICE_ROLE}"`,
      `"${ANON}"`,
      `Bearer ${ANON}`,
    ]) {
      expect([wrapped, isPublishableSupabaseKey(wrapped)]).toEqual([wrapped, false]);
    }
  });

  test('refuses anything else', () => {
    for (const other of [
      '',
      ' ',
      'sb_publishable_',
      'publishable',
      'https://abc.supabase.co',
      'a.b.c',
      'a.!!!.c',
      `a.${Buffer.from('not json').toString('base64url')}.c`,
      `a.${Buffer.from('null').toString('base64url')}.c`,
      `a.${part({ role: 'anon' })}+/.c`,
    ]) {
      expect([other, isPublishableSupabaseKey(other)]).toEqual([other, false]);
    }
  });
});

describe('containsSecretSupabaseKey', () => {
  test('finds a secret key anywhere in a value', () => {
    for (const value of [
      'sb_secret_abc',
      '"sb_secret_abc"',
      'Bearer sb_secret_abc',
      'SB_SECRET_ABC',
      'https://example.com/?key=sb_secret_abc',
      SERVICE_ROLE,
      `"${SERVICE_ROLE}"`,
      `token=${SERVICE_ROLE}&x=1`,
      `${ANON} ${SERVICE_ROLE}`,
      'eyJhbGciOiJIUzI1NiJ9.eyJxxxx.sig', // JWT-shaped, but its payload isn't readable: refused
    ]) {
      expect([value, containsSecretSupabaseKey(value)]).toEqual([value, true]);
    }
  });

  test('leaves ordinary values and publishable keys alone', () => {
    for (const value of [
      '',
      'https://abc.supabase.co',
      'a.b.c',
      'sb_publishable_abc',
      ANON,
      `"${ANON}"`,
    ]) {
      expect([value, containsSecretSupabaseKey(value)]).toEqual([value, false]);
    }
  });
});
