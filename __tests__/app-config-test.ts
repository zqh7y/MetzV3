import { randomBytes } from 'crypto';

import appConfig, { findSecretPublicVariable, isSecretKey } from '../app.config';
import { isSecretSupabaseKey } from '../src/lib/supabase-key';

const part = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (payload: object) => `${part({ alg: 'HS256', typ: 'JWT' })}.${part(payload)}.signature`;
const SERVICE_ROLE = jwt({ iss: 'supabase', role: 'service_role' });
const ANON = jwt({ iss: 'supabase', role: 'anon' });

describe('build-time key check (app.config.ts)', () => {
  test('agrees with the app check on known keys and edge cases', () => {
    const cases = [
      'sb_publishable_abc',
      'sb_secret_abc',
      '  sb_secret_abc ',
      ANON,
      SERVICE_ROLE,
      jwt({ role: 'authenticated' }),
      jwt({}),
      'a.!!!.c',
      'a..c',
      'a.=.c',
      'a.ab=c.d',
      'a.ab==.d',
      `a.${Buffer.from('not json').toString('base64url')}.c`,
      'https://abc.supabase.co',
      '',
      ANON.replace(/\.([^.]+)\./, (_, p) => `.${p}==.`),
      `x.${part({ role: 'anon' })}+/.y`,
      // A stray character inside an anon payload: unsafe in the app, so unsafe here too.
      ...[' ', '!', '\n', '*', '='].map((c) => ANON.replace(/\.(.{4})/, (_, p) => `.${p}${c}`)),
    ];
    for (const key of cases)
      expect([key, isSecretKey(key)]).toEqual([key, isSecretSupabaseKey(key)]);
  });

  test('agrees with the app check on 20,000 random inputs', () => {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_+/=.! ';
    const roles = ['anon', 'service_role', 'authenticated', '', null, 1];
    for (let i = 0; i < 20_000; i++) {
      const bytes = randomBytes(40);
      let key: string;
      if (i % 2 === 0) {
        key = Array.from(
          bytes.subarray(0, 1 + (bytes[0] % 39)),
          (b) => alphabet[b % alphabet.length],
        ).join('');
      } else {
        // Near-valid JWTs: random role, then a random character changed or inserted.
        const token = jwt({ role: roles[bytes[0] % roles.length], n: bytes[1] }).split('');
        const at = bytes[2] % token.length;
        token.splice(at, bytes[4] % 2, alphabet[bytes[3] % alphabet.length]);
        key = token.join('');
      }
      if (isSecretKey(key) !== isSecretSupabaseKey(key))
        throw new Error(`disagree on ${JSON.stringify(key)}`);
    }
  });

  test('finds a secret key in any public variable, and nothing else', () => {
    expect(findSecretPublicVariable({})).toBeNull();
    expect(
      findSecretPublicVariable({
        EXPO_PUBLIC_SUPABASE_URL: 'https://abc.supabase.co',
        EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_abc',
        EXPO_PUBLIC_OTHER: 'a.b.c',
        SUPABASE_SECRET_KEY: 'sb_secret_not_public', // not EXPO_PUBLIC_: never bundled
      }),
    ).toBeNull();
    expect(findSecretPublicVariable({ EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: ANON })).toBeNull();
    expect(findSecretPublicVariable({ EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_x' })).toBe(
      'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    );
    expect(findSecretPublicVariable({ EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: SERVICE_ROLE })).toBe(
      'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    );
    expect(findSecretPublicVariable({ EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'x.!!.y' })).toBe(
      'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    );
    expect(findSecretPublicVariable({ EXPO_PUBLIC_ANYTHING: ' sb_secret_x' })).toBe(
      'EXPO_PUBLIC_ANYTHING',
    );
    expect(findSecretPublicVariable({ EXPO_PUBLIC_ANYTHING: SERVICE_ROLE })).toBe(
      'EXPO_PUBLIC_ANYTHING',
    );
    expect(findSecretPublicVariable({ EXPO_PUBLIC_ANYTHING: ANON })).toBeNull();
  });

  test('the config throws on a secret key and passes the config through otherwise', () => {
    const config = { name: 'Metz', slug: 'metz' };
    const saved = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    try {
      process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_abc';
      expect(appConfig({ config } as never)).toBe(config);
      process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_secret_abc';
      expect(() => appConfig({ config } as never)).toThrow('holds a secret key');
    } finally {
      if (saved === undefined) delete process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
      else process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = saved;
    }
  });
});
