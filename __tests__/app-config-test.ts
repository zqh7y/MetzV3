import { readFileSync } from 'fs';
import { join } from 'path';

import appConfig, {
  containsSecretSupabaseKey as configContains,
  findUnsafePublicVariable,
  isPublishableSupabaseKey as configIsPublishable,
} from '../app.config';
import { hasGoogleMap } from '../src/features/map/has-map';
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

describe('test builds’ made-up address and package (app.config.ts)', () => {
  const names = ['EXPO_PUBLIC_SUPABASE_URL', 'EAS_BUILD_PROFILE', 'GOOGLE_MAPS_ANDROID_API_KEY'];
  let saved: (string | undefined)[];
  beforeEach(() => {
    saved = names.map((name) => process.env[name]);
  });
  afterEach(() => {
    names.forEach((name, i) => {
      if (saved[i] === undefined) delete process.env[name];
      else process.env[name] = saved[i];
    });
  });
  const run = (url: string, profile: string, androidPackage?: string) => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = url;
    process.env.EAS_BUILD_PROFILE = profile;
    process.env.GOOGLE_MAPS_ANDROID_API_KEY = 'AIza' + 'x'.repeat(35);
    const config = { name: 'Metz', slug: 'metz', android: { package: androidPackage, config: {} } };
    return appConfig({ config } as never);
  };
  const REAL = 'https://abcdefghijklmnop.supabase.co';

  test('only a test build with the test package takes the made-up address', () => {
    for (const url of [
      'https://metz-preview.invalid',
      'https://metz-preview.invalid/',
      'https://a.b.INVALID',
      'http://x.invalid:54321',
    ]) {
      expect(() => run(url, 'production', 'com.zqh7y.metz')).toThrow('made-up address');
      expect(() => run(url, 'demo', 'com.zqh7y.metz')).toThrow('made-up address');
      expect(() => run(url, 'demo')).toThrow('made-up address');
      expect(run(url, 'demo', 'com.zqh7y.metz.test').android?.config?.googleMaps).toBeDefined();
    }
    expect(run(REAL, 'production', 'com.zqh7y.metz')).toBeDefined();
    expect(run('https://invalid.supabase.co', 'production', 'com.zqh7y.metz')).toBeDefined();
  });

  test('a production build refuses the test package, or none', () => {
    expect(() => run(REAL, 'production', 'com.zqh7y.metz.test')).toThrow('final Android package');
    expect(() => run(REAL, 'production')).toThrow('final Android package');
    expect(run(REAL, 'production', 'com.zqh7y.metz').android?.package).toBe('com.zqh7y.metz');
    expect(run(REAL, 'preview', 'com.zqh7y.metz.test').android?.package).toBe(
      'com.zqh7y.metz.test',
    );
  });

  test('app.json’s package is still the test one (the final name needs a .test one for demo)', () => {
    const appJson = JSON.parse(readFileSync(join(__dirname, '..', 'app.json'), 'utf8'));
    expect(appJson.expo.android.package).toMatch(/\.test$/);
  });
});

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

  test('the Google web client ID must be exactly one; a Google client secret stops the build anywhere', () => {
    const id = '123456789012-abc123def456ghi789jkl012mno345pq.apps.googleusercontent.com';
    expect(findUnsafePublicVariable({ EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: id })).toBeNull();
    for (const value of [
      // Spaces would reach Google as part of the ID, which then refuses every sign-in.
      ` ${id}\n`,
      `${id} `,
      'GOCSPX-abcdefghijklmnopqrstuvwxyz12',
      `${id} GOCSPX-abc`,
      `https://${id}`,
      'abc.apps.googleusercontent.com',
      '123-ABC.apps.googleusercontent.com',
      `${id}.evil.example`,
    ]) {
      expect([
        value,
        findUnsafePublicVariable({ EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: value }),
      ]).toEqual([value, 'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID']);
    }
    for (const value of ['GOCSPX-abcdefghijklmnopqrstuvwxyz12', 'x gocspx-abc']) {
      expect(findUnsafePublicVariable({ EXPO_PUBLIC_ANYTHING: value })).toBe(
        'EXPO_PUBLIC_ANYTHING',
      );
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

  test('the Google Maps key reaches the Android config only when it is exactly a key', () => {
    // Built here, not written out, so the secret scan doesn't take it for a real key.
    const key = 'AIza' + 'Sy0_-abcdefghijklmnopqrstuvwxyz1'.padEnd(35, 'Z');
    const config = { name: 'Metz', slug: 'metz', android: { package: 'x.y', config: {} } };
    const names = ['GOOGLE_MAPS_ANDROID_API_KEY', 'EAS_BUILD_PROFILE'] as const;
    const saved = names.map((name) => process.env[name]);
    const run = (value: string | undefined, profile?: string) => {
      for (const [name, v] of [
        [names[0], value],
        [names[1], profile],
      ] as const) {
        if (v === undefined) delete process.env[name];
        else process.env[name] = v;
      }
      return appConfig({ config } as never);
    };
    try {
      expect(run(key).android?.config?.googleMaps).toEqual({ apiKey: key });
      expect(run(key).android?.package).toBe('x.y');
      // The app can't read android.config (Expo leaves it out), so it reads this flag, never the key.
      expect(hasGoogleMap(run(key).extra)).toBe(true);
      expect(JSON.stringify(run(key).extra)).not.toContain(key);
      expect(hasGoogleMap(run(undefined).extra)).toBe(false);
      expect(hasGoogleMap(run(undefined, 'preview').extra)).toBe(false);
      expect(config.android.config).toEqual({}); // the given config is left as it was
      expect(run(undefined)).toBe(config);
      expect(run('')).toBe(config);
      expect(run(undefined, 'preview')).toBe(config);
      expect(() => run(undefined, 'production')).toThrow('is not set');
      expect(run(key, 'production').android?.config?.googleMaps?.apiKey).toBe(key);
      for (const value of [
        ` ${key}`,
        `${key}\n`,
        `"${key}"`,
        `${key}x`,
        key.slice(0, -1),
        `BIza${key.slice(4)}`,
        `${key.slice(0, 20)}.${key.slice(21)}`,
      ]) {
        expect(() => run(value)).toThrow('must be exactly a Google Maps API key');
      }
    } finally {
      names.forEach((name, i) => {
        if (saved[i] === undefined) delete process.env[name];
        else process.env[name] = saved[i];
      });
    }
  });
});
