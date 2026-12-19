/**
 * Whether this build draws Google's map in New meeting and Edit meeting. app.config.ts sets
 * `extra.googleMap` only when the Maps key is set: Expo leaves `android.config`, where the key goes,
 * out of the config the app can read (`Constants.expoConfig`), so the key can't be looked for there.
 */
export function hasGoogleMap(extra: unknown): boolean {
  return (
    typeof extra === 'object' &&
    extra !== null &&
    (extra as { googleMap?: unknown }).googleMap === true
  );
}
