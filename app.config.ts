// Runs before every build, bundle and `expo start`. Everything in EXPO_PUBLIC_* variables is
// copied into the app, where anyone can read it, so a secret Supabase key must stop the build here,
// before it ships. The app checks again when it starts (src/lib/supabase.ts).
//
// Expo loads this file on its own and cannot import the app's other TypeScript files, so the check
// is repeated here. __tests__/app-config-test.ts makes sure it agrees with src/lib/supabase-key.ts.
import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => {
  const name = findSecretPublicVariable(process.env);
  if (name) {
    throw new Error(
      `${name} holds a secret key. Only the Supabase URL and the publishable key may be in ` +
        `EXPO_PUBLIC_* variables: secret keys belong in Edge Function secrets.`,
    );
  }
  return config as ExpoConfig;
};

/** The first EXPO_PUBLIC_* variable that holds a secret Supabase key, or null. */
export function findSecretPublicVariable(env: Record<string, string | undefined>): string | null {
  for (const [name, value] of Object.entries(env)) {
    if (!name.startsWith('EXPO_PUBLIC_') || !value) continue;
    const secret =
      name === 'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY'
        ? isSecretKey(value)
        : // Other variables (a URL has dots too) only for the unmistakable secret forms.
          value.trim().startsWith('sb_secret_') ||
          (/^eyJ[\w-]*\.eyJ[\w-]*\.[\w-]*$/.test(value.trim()) && isSecretKey(value));
    if (secret) return name;
  }
  return null;
}

/** Same rule as isSecretSupabaseKey in src/lib/supabase-key.ts. */
export function isSecretKey(key: string): boolean {
  const trimmed = key.trim();
  if (trimmed.startsWith('sb_secret_')) return true;
  if (trimmed.startsWith('sb_publishable_')) return false;
  const parts = trimmed.split('.');
  if (parts.length !== 3) return false;
  try {
    if (!/^[A-Za-z0-9_+/-]*=*$/.test(parts[1])) return true;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(Buffer.from(base64, 'base64').toString('latin1')) as {
      role?: unknown;
    };
    return payload.role !== 'anon';
  } catch {
    return true;
  }
}
