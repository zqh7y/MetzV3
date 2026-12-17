import { readFileSync } from 'fs';
import { join } from 'path';

import appConfig, {
  containsSecretSupabaseKey as configContains,
  findUnsafePublicVariable,
  isPublishableSupabaseKey as configIsPublishable,
} from '../app.config';
import { containsSecretSupabaseKey, isPublishableSupabaseKey } from '../src/lib/supabase-key';

const part = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (payload: object) => `${part({ alg: 'HS256', typ: 'JWT' })}.${part(payload)}.signature`;
const SERVICE_ROLE = jwt({ iss: 'supabase', role: 'service_role' });
const ANON = jwt({ iss: 'supabase', role: 'anon' });

function sharedBlock(file: string) {
  const source = readFileSync(join(__dirname, '..', file), 'utf8');
  const start = source.indexOf('// --- shared key rules: start ---');
  const end = source.indexOf('// --- shared key rules: end ---');
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return source.slice(start, end);
}

describe('build-time key check (app.config.ts)', () => {
  test('its key rules are an exact copy of the app’s', () => {
    expect(sharedBlock('app.config.ts')).toBe(sharedBlock('src/lib/supabase-key.ts'));
  });

  test('and they behave the same on known keys and edge cases', () => {
    const cases = [
      'sb_publishable_abc',
      'sb_secret_abc',
      '"sb_secret_abc"',
      'Bearer sb_secret_abc',
      ANON,
      SERVICE_ROLE,
      `"${SERVICE_ROLE}"`,
      jwt({}),
      'a.!!!.c',
      'https://abc.supabase.co',
      '',
    ];
    for (const value of cases) {
      expect(configIsPublishable(value)).toBe(isPublishableSupabaseKey(value));
      expect(configContains(value)).toBe(containsSecretSupabaseKey(value));
    }
  });

  test('stops a key variable that is not exactly a publishable key', () => {
    const unsafe = (value: string) =>
      findUnsafePublicVariable({ EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: value });
    expect(unsafe('sb_publishable_abc')).toBeNull();
    expect(unsafe(ANON)).toBeNull();
    for (const value of [
      'sb_secret_abc',
      '"sb_secret_abc"',
      "'sb_secret_abc'",
      'Bearer sb_secret_abc',
      SERVICE_ROLE,
      `"${SERVICE_ROLE}"`,
      'x.!!.y',
      'anything else',
    ]) {
      expect([value, unsafe(value)]).toEqual([value, 'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY']);
    }
  });

  test('stops any other public variable that contains a secret key', () => {
    expect(
      findUnsafePublicVariable({
        EXPO_PUBLIC_SUPABASE_URL: 'https://abc.supabase.co',
        EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_abc',
        EXPO_PUBLIC_OTHER: 'a.b.c',
        EXPO_PUBLIC_ANON: ANON,
        SUPABASE_SECRET_KEY: 'sb_secret_not_public', // not EXPO_PUBLIC_: never bundled
      }),
    ).toBeNull();
    for (const value of [' sb_secret_x', '"sb_secret_x"', SERVICE_ROLE, `"${SERVICE_ROLE}"`]) {
      expect([value, findUnsafePublicVariable({ EXPO_PUBLIC_ANYTHING: value })]).toEqual([
        value,
        'EXPO_PUBLIC_ANYTHING',
      ]);
    }
  });

  test('the config throws on an unsafe key and passes the config through otherwise', () => {
    const config = { name: 'Metz', slug: 'metz' };
    const saved = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    try {
      process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_abc';
      expect(appConfig({ config } as never)).toBe(config);
      process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = '"sb_secret_abc"';
      expect(() => appConfig({ config } as never)).toThrow(
        'must be exactly the Supabase publishable key',
      );
    } finally {
      if (saved === undefined) delete process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
      else process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = saved;
    }
  });
});
