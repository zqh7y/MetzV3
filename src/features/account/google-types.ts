// What the app needs from Google's sign-in on the phone. google.native.ts gives it on Android and
// iOS; google.ts (the web build) gives nothing, so the web shows no Google button. Tests pass fakes.

/** What Google's sheet gave: its signed ID token, or why there is none. */
export type GoogleToken = { idToken: string } | 'cancelled' | 'unavailable' | 'failed';

export type Google = {
  /**
   * Shows Google's own sign-in sheet. The token it returns carries `hashedNonce` (the SHA-256 of a
   * one-time random value), which Supabase Auth checks against the value itself, so a copied token
   * is useless without that value. (Supabase Auth doesn't remember values it has seen: a token
   * copied with its value works until it expires, about an hour.)
   */
  sheet: (hashedNonce: string) => Promise<GoogleToken>;
  /**
   * Forgets what Google's sign-in component kept on this phone about this Google account (its
   * name, email and picture address, encrypted), and Metz's permission at Google: the next Google
   * sign-in asks again. Takes the Google account id (the token's "sub"), which is how the component
   * files what it keeps (an email could differ in capitals). Best effort: never throws.
   */
  forget: (googleId: string) => Promise<void>;
};

/** A one-time random value for a Google sign-in, and its SHA-256, both as hex. */
export type Nonce = { raw: string; hashed: string };
