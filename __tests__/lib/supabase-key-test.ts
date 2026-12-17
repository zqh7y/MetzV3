import { isSecretSupabaseKey } from '../../src/lib/supabase-key';

function jwt(payload: object) {
  const part = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'HS256', typ: 'JWT' })}.${part(payload)}.signature`;
}

describe('isSecretSupabaseKey', () => {
  test('allows publishable keys', () => {
    expect(isSecretSupabaseKey('sb_publishable_abc123')).toBe(false);
    expect(isSecretSupabaseKey(jwt({ iss: 'supabase', role: 'anon' }))).toBe(false);
  });

  test('catches secret keys', () => {
    expect(isSecretSupabaseKey('sb_secret_abc123')).toBe(true);
    expect(isSecretSupabaseKey('  sb_secret_abc123  ')).toBe(true);
    expect(isSecretSupabaseKey(jwt({ iss: 'supabase', role: 'service_role' }))).toBe(true);
    expect(isSecretSupabaseKey(jwt({ iss: 'supabase', role: 'authenticated' }))).toBe(true);
    expect(isSecretSupabaseKey(jwt({ iss: 'supabase' }))).toBe(true);
  });

  test('treats a JWT-shaped value that does not decode as unsafe', () => {
    expect(isSecretSupabaseKey('a.!!!.c')).toBe(true);
    expect(isSecretSupabaseKey(`a.${Buffer.from('not json').toString('base64url')}.c`)).toBe(true);
  });

  test('handles payloads with base64url characters and padding', () => {
    const payload = { role: 'anon', note: '>>>???~~~' };
    const padded = jwt(payload).replace(/\.([^.]+)\./, (_, p) => `.${p}==.`);
    expect(isSecretSupabaseKey(padded)).toBe(false);
  });
});
