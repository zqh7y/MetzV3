// Runs before every build, bundle and `expo start`. Everything in EXPO_PUBLIC_* variables is
// copied into the app, where anyone can read it, so a secret Supabase key must stop the build here,
// before it ships. The app checks the key again when it starts (src/lib/supabase.ts).
//
// Expo loads this file on its own and cannot import the app's other TypeScript files, so the key
// rules below are an exact copy of src/lib/supabase-key.ts. __tests__/app-config-test.ts fails if the
// two copies ever differ.
import type { ConfigContext, ExpoConfig } from 'expo/config';

const KEY_VARIABLE = 'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY';
// Google sign-in's web client ID: public by design (it is in every token Google makes for Metz).
// Its client secret (GOCSPX-...) is not, and Metz doesn't need it at all.
const GOOGLE_CLIENT_ID_VARIABLE = 'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID';
const GOOGLE_CLIENT_ID = /^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/;
// Google Maps on Android (the place picker's map in New meeting and Edit meeting). Google's design puts this key in the app's Android
// manifest, where anyone with the app can read it: it is safe only when Google Cloud restricts it to
// Metz's package and signing key (SHA-1) and to the Maps SDK for Android. Not an EXPO_PUBLIC_
// variable: it goes into the manifest, not the JavaScript.
const MAPS_KEY_VARIABLE = 'GOOGLE_MAPS_ANDROID_API_KEY';
const MAPS_KEY = /^AIza[0-9A-Za-z_-]{35}$/;
// Test builds' made-up Supabase address (".invalid" never resolves), which the app answers with a
// pretend backend (src/lib/preview-backend.ts). Never in a store build.
const MADE_UP_ADDRESS = /^https?:\/\/[^/]*\.invalid(?:[/:]|$)/i;
// Test builds' Android package ends in ".test" (app.json). Google Play never gets it: a package name
// can never change once an app is there, so a production build needs Metz's final one.
const TEST_PACKAGE = /\.test$/;

export default ({ config }: ConfigContext): ExpoConfig => {
  const name = findUnsafePublicVariable(process.env);
  if (name) {
    throw new Error(
      name === KEY_VARIABLE
        ? `${KEY_VARIABLE} must be exactly the Supabase publishable key (sb_publishable_..., or the ` +
            `legacy anon key), with nothing around it. Secret keys never go in EXPO_PUBLIC_* variables.`
        : name === GOOGLE_CLIENT_ID_VARIABLE
          ? `${GOOGLE_CLIENT_ID_VARIABLE} must be exactly Google's web client ID ` +
            `(...apps.googleusercontent.com), with nothing around it.`
          : `${name} holds a secret key. Secret keys never go in EXPO_PUBLIC_* variables: ` +
            `they belong in Edge Function secrets.`,
    );
  }
  const production = process.env.EAS_BUILD_PROFILE === 'production';
  const androidPackage = config.android?.package;
  const testPackage = androidPackage !== undefined && TEST_PACKAGE.test(androidPackage);
  if (production && (androidPackage === undefined || testPackage)) {
    throw new Error(
      `A production build needs Metz's final Android package name in app.json, not ` +
        `${androidPackage ?? 'none'}: the test package never goes to Google Play.`,
    );
  }
  if (
    MADE_UP_ADDRESS.test(process.env.EXPO_PUBLIC_SUPABASE_URL ?? '') &&
    (production || !testPackage)
  ) {
    throw new Error(
      "EXPO_PUBLIC_SUPABASE_URL is the test builds' made-up address, which only a pretend backend " +
        'answers: only a test build (its package ending in .test, never production) may use it.',
    );
  }
  const mapsKey = process.env[MAPS_KEY_VARIABLE];
  if (mapsKey && !MAPS_KEY.test(mapsKey)) {
    throw new Error(
      `${MAPS_KEY_VARIABLE} must be exactly a Google Maps API key (AIza..., 39 characters), ` +
        `with nothing around it.`,
    );
  }
  if (!mapsKey) {
    if (process.env.EAS_BUILD_PROFILE === 'production') {
      throw new Error(
        `${MAPS_KEY_VARIABLE} is not set, so the place picker's map would be blank. Set it in the ` +
          `production EAS environment.`,
      );
    }
    return config as ExpoConfig;
  }
  return {
    ...config,
    android: {
      ...config.android,
      config: { ...config.android?.config, googleMaps: { apiKey: mapsKey } },
    },
    // Expo leaves android.config out of the config the app can read, so the app learns that the map
    // is there from this flag (src/features/map/has-map.ts). Never the key itself.
    extra: { ...config.extra, googleMap: true },
  } as ExpoConfig;
};

/**
 * The first EXPO_PUBLIC_* variable that is unsafe to build with, or null: the key variable unless it
 * is exactly a publishable key, the Google client ID variable unless it is exactly a client ID, any
 * other variable if a secret Supabase key or a Google client secret appears anywhere in it.
 */
export function findUnsafePublicVariable(env: Record<string, string | undefined>): string | null {
  for (const [name, value] of Object.entries(env)) {
    if (!name.startsWith('EXPO_PUBLIC_') || !value) continue;
    const unsafe =
      name === KEY_VARIABLE
        ? !isPublishableSupabaseKey(value)
        : name === GOOGLE_CLIENT_ID_VARIABLE
          ? !GOOGLE_CLIENT_ID.test(value)
          : containsSecretSupabaseKey(value) || /GOCSPX-/i.test(value);
    if (unsafe) return name;
  }
  return null;
}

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
