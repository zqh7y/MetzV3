// Everything the account screens ask Supabase to do. Errors come back as a short reason the screens
// turn into words; the server's own message is never shown or logged (it can contain the email).
import type { SupabaseClient, User } from '@supabase/supabase-js';
import {
  CryptoDigestAlgorithm,
  CryptoEncoding,
  digestStringAsync,
  getRandomBytes,
} from 'expo-crypto';

import type { Google, GoogleToken, Nonce } from './google-types';
import { type InterestId, tidyInterests } from './interests';
import { TERMS_VERSION } from './rules';

export type AccountError =
  | 'wrong-email-or-password'
  | 'email-not-confirmed'
  | 'weak-password'
  | 'same-password'
  | 'wrong-or-expired-code'
  | 'too-many-tries'
  | 'too-young'
  | 'impossible-birth-date'
  | 'terms-out-of-date'
  | 'invalid-name'
  /** An interest not on Metz's list (a modified or outdated app): the database refused it. */
  | 'invalid-interests'
  | 'account-exists'
  | 'confirm-password-first'
  | 'signed-out'
  | 'offline'
  /** The person closed Google's sheet: the screens show nothing. */
  | 'google-cancelled'
  /** No Google sign-in on this phone (no Google Play services), or in this build. */
  | 'google-unavailable'
  | 'google-failed'
  /** The email's account was made with Google and has no password: it signs in with Google. */
  | 'google-account'
  /** Deleting: the Google account chosen isn't the one this Metz account signs in with. */
  | 'different-google-account'
  /**
   * The email already has a Metz account, and Google doesn't vouch for the address (not Gmail, not a
   * Google Workspace one), so the database refused to add this Google account to it.
   */
  | 'google-email-has-account'
  | 'unknown';

export type Result<T = void> = { ok: true; value: T } | { ok: false; error: AccountError };

export type Account = {
  displayName: string;
  termsVersion: string;
  createdAt: string;
  /** What the organiser likes to do (interests.ts). Null: never asked; empty: asked, chose none. */
  interests: InterestId[] | null;
};

type ErrorLike = { code?: string; status?: number; name?: string; hint?: string; message?: string };

const ok = <T>(value: T): Result<T> => ({ ok: true, value });
const fail = (error: AccountError): Result<never> => ({ ok: false, error });

/** Maps a Supabase Auth or database error to a reason. Unknown errors stay 'unknown'. */
export function reasonFor(error: ErrorLike): AccountError {
  // No answer from the server at all.
  if (
    error.name === 'AuthRetryableFetchError' ||
    /network request failed|failed to fetch/i.test(error.message ?? '')
  ) {
    return 'offline';
  }
  switch (error.code) {
    case 'invalid_credentials':
      return 'wrong-email-or-password';
    case 'email_not_confirmed':
      return 'email-not-confirmed';
    case 'weak_password':
      return 'weak-password';
    case 'same_password':
      return 'same-password';
    case 'otp_expired':
      return 'wrong-or-expired-code';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'too-many-tries';
    case 'session_not_found':
    case 'refresh_token_not_found':
    // The session is too old to set a password without signing in again.
    case 'reauthentication_needed':
      return 'signed-out';
    // Setting a password from a password session needs the current one.
    case 'current_password_required':
      return 'confirm-password-first';
    // From the database (supabase/migrations/20261217184648_accounts.sql).
    case '23514':
      if (error.hint === 'birth_date') return 'impossible-birth-date';
      if (error.hint === 'terms') return 'terms-out-of-date';
      if (error.hint === 'interests') return 'invalid-interests';
      return 'invalid-name';
    case '23502':
      return 'invalid-name';
    case '23505':
      return 'account-exists';
    case '42501':
      return error.hint === 'reauthenticate' ? 'confirm-password-first' : 'signed-out';
  }
  if (error.status === 429) return 'too-many-tries';
  return 'unknown';
}

async function attempt<T>(
  run: () => Promise<{ error: ErrorLike | null; value: T }>,
): Promise<Result<T>> {
  try {
    const { error, value } = await run();
    return error ? fail(reasonFor(error)) : ok(value);
  } catch (error) {
    return fail(reasonFor((error ?? {}) as ErrorLike));
  }
}

/** A one-time random value (32 bytes) and its SHA-256, both as hex, for a Google sign-in. */
export async function makeNonce(): Promise<Nonce> {
  const raw = Array.from(getRandomBytes(32), (byte) => byte.toString(16).padStart(2, '0')).join('');
  const hashed = await digestStringAsync(CryptoDigestAlgorithm.SHA256, raw, {
    encoding: CryptoEncoding.HEX,
  });
  return { raw, hashed };
}

/** The Google account ids (Google's "sub") a Metz user signs in with. */
function googleIdsOf(user: Pick<User, 'identities'> | null | undefined): string[] {
  return (user?.identities ?? [])
    .filter((identity) => identity.provider === 'google')
    .flatMap((identity) => {
      const sub = identity.identity_data?.sub;
      return [typeof sub === 'string' ? sub : identity.id];
    });
}

/**
 * The "sub" (Google account id) in a Google ID token, read without checking its signature: only to
 * refuse early a token for another Google account. Supabase Auth checks the signature itself.
 */
export function googleIdIn(idToken: string): string | null {
  try {
    const part = idToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = part.padEnd(part.length + ((4 - (part.length % 4)) % 4), '=');
    const { sub } = JSON.parse(atob(padded)) as { sub?: unknown };
    return typeof sub === 'string' && sub !== '' ? sub : null;
  } catch {
    return null;
  }
}

const googleFailure: Record<Exclude<GoogleToken, object>, AccountError> = {
  cancelled: 'google-cancelled',
  unavailable: 'google-unavailable',
  failed: 'google-failed',
};

type Options = {
  /** Google's sign-in on this phone, or null where there is none (the web, tests). */
  google?: Google | null;
  /** Tests pass their own. */
  nonce?: () => Promise<Nonce>;
};

export function createAccountApi(client: SupabaseClient, options: Options = {}) {
  const auth = client.auth;
  const google = options.google ?? null;
  const nonce = options.nonce ?? makeNonce;

  /** Forgets the session on this phone. False if the phone's secure storage refused. */
  async function forgetHere(): Promise<boolean> {
    try {
      await auth.signOut({ scope: 'local' });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * After an emailed code (signing up, or a forgotten password): sets the password the person chose,
   * signs in with it, and ends every other session, the code's included. Supabase lets a session from
   * an emailed code change the password without the current one (that is how a reset works), so such a
   * session is never kept: whoever stole it could set their own password, sign in with it, and delete
   * the account. A password session needs the current password to change it.
   * Safe to call again if a step fails: a password that is already the same counts as set.
   */
  async function setPassword(email: string, password: string): Promise<Result> {
    const set = await attempt(async () => {
      const { error } = await auth.updateUser({ password });
      return { error: error?.code === 'same_password' ? null : error, value: undefined };
    });
    if (!set.ok) return set;
    const signedIn = await attempt(async () => ({
      error: (await auth.signInWithPassword({ email, password })).error,
      value: undefined,
    }));
    if (!signedIn.ok) return signedIn;
    // Best effort: the phone already holds only the password session, so if the server can't be
    // reached, the code's session is left only on the server, unused, until it expires.
    await attempt(async () => ({
      error: (await auth.signOut({ scope: 'others' })).error,
      value: undefined,
    }));
    return ok(undefined);
  }

  /**
   * After an emailed code that worked: sets the password. If that fails, the code is used up and its
   * session is no use, so it is forgotten on this phone now rather than at the next start (best
   * effort: without a connection, the next start forgets it).
   */
  async function afterCode(email: string, password: string): Promise<Result> {
    const set = await setPassword(email, password);
    if (!set.ok) await forgetHere();
    return set;
  }

  /**
   * Checks an emailed code. An account made with Google has no email sign-in and can't be given a
   * password (the database refuses it: supabase/migrations/20261217222600_google_sign_in.sql), so
   * its code session is ended at once and the person is told to use Google.
   */
  async function verifyCode(
    email: string,
    code: string,
    type: 'email' | 'recovery',
  ): Promise<Result> {
    const verified = await attempt(async () => {
      const { data, error } = await auth.verifyOtp({ email, token: code, type });
      return { error, value: data?.user?.identities };
    });
    if (!verified.ok) return verified;
    if (verified.value && !verified.value.some((identity) => identity.provider === 'email')) {
      await forgetHere();
      return fail('google-account');
    }
    return ok(undefined);
  }

  /**
   * Google's sheet, then its token to Supabase Auth, which checks it and signs the person in, then a
   * refreshed session. Whenever this ends without a session kept on the phone, Google's copy of that
   * Google account here is forgotten too (google-types.ts).
   */
  async function googleSignIn(isAllowed: (googleId: string) => boolean): Promise<Result> {
    if (!google) return fail('google-unavailable');
    let made: Nonce;
    try {
      made = await nonce();
    } catch {
      return fail('google-failed');
    }
    const token = await google.sheet(made.hashed);
    if (typeof token === 'string') return fail(googleFailure[token]);
    const googleId = googleIdIn(token.idToken);
    if (!googleId) return fail('google-failed');
    if (!isAllowed(googleId)) {
      await google.forget(googleId);
      return fail('different-google-account');
    }
    let refusedLink = false;
    const signedIn = await attempt(async () => {
      const { error } = await auth.signInWithIdToken({
        provider: 'google',
        token: token.idToken,
        nonce: made.raw,
      });
      // The database's refusal to add a Google account to an existing one
      // (20261217222600_google_sign_in.sql) reaches the app only as this answer of the login server.
      refusedLink = error?.status === 500 && error.message === 'Error creating identity';
      return { error, value: undefined };
    });
    if (!signedIn.ok) {
      await google.forget(googleId);
      return refusedLink ? fail('google-email-has-account') : signedIn;
    }
    // The first session comes back with Google's name and picture address in it (and Supabase would
    // send it to the database with each request), which the database didn't keep. A refreshed
    // session is made from what the database kept. Without one, the first isn't kept either: the
    // person tries again.
    const refreshed = await attempt(async () => ({
      error: (await auth.refreshSession()).error,
      value: undefined,
    }));
    if (!refreshed.ok) {
      await forgetHere();
      await google.forget(googleId);
      return refreshed;
    }
    return ok(undefined);
  }

  /** After a new sign-in: deletes the account, then forgets the session and Google's copy here. */
  async function deleteNow(user: Pick<User, 'identities' | 'email'> | undefined): Promise<Result> {
    const deleted = await attempt(async () => ({
      error: (await client.rpc('delete_my_account')).error,
      value: undefined,
    }));
    if (!deleted.ok) return deleted;
    // The server has already ended every session of the deleted user. The account is gone even if
    // the phone can't forget the session: the database refuses that session from now on.
    await forgetHere();
    await forgetGoogle(user);
    return ok(undefined);
  }

  /** The user of the session on this phone, if any. Never throws. */
  async function signedInUser(): Promise<User | undefined> {
    try {
      return (await auth.getSession()).data?.session?.user ?? undefined;
    } catch {
      return undefined;
    }
  }

  /** Whether two emails are the same address (Supabase Auth keeps them in lower case). */
  function sameEmail(a: string | undefined, b: string): boolean {
    return a !== undefined && a !== '' && a.toLowerCase() === b.toLowerCase();
  }

  /** Forgets Google's copy on this phone of each Google account the user signs in with. */
  async function forgetGoogle(user: Pick<User, 'identities'> | null | undefined) {
    if (!google) return;
    for (const googleId of googleIdsOf(user)) await google.forget(googleId);
  }

  /**
   * Step 2 of signing up: the database checks the age, the terms and the name. Someone under 16 is
   * refused and the database deletes their sign-up at once; the app then forgets the session too.
   * Only if the session signed in now is still `forEmail`'s: on the web another tab can sign
   * someone else in between the screen showing and this call, and the answers typed for one person
   * must never make another's account. (The refusal of a date this phone remembers applies to whoever
   * is signed in, so it passes none.)
   */
  async function createAccount(
    birthDate: string,
    displayName: string,
    forEmail: string | undefined,
  ): Promise<Result> {
    // Who is signing up, read before the database may delete them: to forget Google's copy after.
    const user = google || forEmail !== undefined ? await signedInUser() : undefined;
    if (forEmail !== undefined && !sameEmail(user?.email, forEmail)) return fail('signed-out');
    const created = await attempt(async () => {
      const { data, error } = await client.rpc('create_my_account', {
        birth_date: birthDate,
        terms_version: TERMS_VERSION,
        display_name: displayName,
      });
      return { error, value: data as unknown };
    });
    if (!created.ok) return created;
    if (created.value === 'too_young') {
      // Signed up with Google: Google's copy on this phone (name, picture) goes too, and the
      // permission they gave Metz at Google is taken back.
      await forgetHere();
      await forgetGoogle(user);
      return fail('too-young');
    }
    return created.value === 'created' ? ok(undefined) : fail('unknown');
  }

  return {
    /** Whether this phone and build can sign in with Google. */
    hasGoogle: google !== null,

    /**
     * "Sign in with Google": signs in to the account with the Google account's email, or starts a
     * new one, which still has to finish signing up (age, terms, name) like an email sign-up.
     */
    signInWithGoogle: () => googleSignIn(() => true),

    /**
     * Step 1 of signing up: Supabase emails a code to confirm the address. No password yet: it is set
     * after the code (confirmEmail). Asking for a code wipes any password someone else gave the same
     * email in an unfinished sign-up, so they can't sign in once its owner confirms it. Also used to
     * send a new code. The app shows the same thing whether or not the email already has an account
     * (an existing one gets a sign-in code); Supabase's answer itself can still differ in its details:
     * see docs/legal/risk-assessment.md.
     */
    sendSignUpCode: (email: string) =>
      attempt(async () => ({
        error: (await auth.signInWithOtp({ email, options: { shouldCreateUser: true } })).error,
        value: undefined,
      })),

    /**
     * The code from the sign-up email, then the password the person chose (setPassword). If the code
     * worked but the password couldn't be set (no connection, say), the code is used up: the person
     * asks for a new one on the same screen. The code's session alone never counts as signed in
     * (account-watcher.ts); it is forgotten here at once (afterCode), or when the app next starts if
     * the server can't be reached.
     */
    confirmEmail: async (email: string, code: string, password: string): Promise<Result> => {
      const confirmed = await verifyCode(email, code, 'email');
      return confirmed.ok ? afterCode(email, password) : confirmed;
    },

    setPassword,

    signIn: (email: string, password: string) =>
      attempt(async () => ({
        error: (await auth.signInWithPassword({ email, password })).error,
        value: undefined,
      })),

    /**
     * Emails a code to reset the password. The app shows the same thing whether or not the email has
     * an account: Supabase answers "too many" only for an email with one (asked again within a minute,
     * or past the hourly email limit), and at once for one without, so that answer counts as sent.
     */
    requestPasswordReset: async (email: string): Promise<Result> => {
      const asked = await attempt(async () => ({
        error: (await auth.resetPasswordForEmail(email)).error,
        value: undefined,
      }));
      return !asked.ok && asked.error === 'too-many-tries' ? ok(undefined) : asked;
    },

    /**
     * The code from the reset email and the new password, together: the code signs the person in, then
     * setPassword sets the new password and replaces that session with a password one. Setting the
     * password ends the person's sessions everywhere else.
     */
    confirmPasswordReset: async (
      email: string,
      code: string,
      newPassword: string,
    ): Promise<Result> => {
      const confirmed = await verifyCode(email, code, 'recovery');
      return confirmed.ok ? afterCode(email, newPassword) : confirmed;
    },

    /** The last step of signing up, for the email the screen shows (none given: nothing is sent). */
    createAccount: (birthDate: string, displayName: string, forEmail: string) =>
      createAccount(birthDate, displayName, forEmail ?? ''),

    /**
     * This phone remembers an under-16 refusal (age-refusal.ts) and someone has an unfinished sign-up
     * here, after a Google sign-in say: the remembered date of birth goes to the database, which
     * refuses it and deletes the sign-up and its records at once, as for a refusal while signing up.
     * The name is empty, so nothing can be created: if the server's date already makes them 16, the
     * database refuses the name and the sign-up waits for the nightly clean-up.
     */
    refuseSignUp: (birthDate: string) => createAccount(birthDate, '', undefined),

    /** The signed-in person's account, or null if they haven't finished signing up. */
    loadAccount: (userId: string) =>
      attempt(async () => {
        const { data, error } = await client
          .from('accounts')
          .select('display_name, terms_version, created_at, interests')
          .eq('id', userId)
          .maybeSingle();
        const value: Account | null = data
          ? {
              displayName: data.display_name,
              termsVersion: data.terms_version,
              createdAt: data.created_at,
              // Only the ones this version of the app knows, in the list's order.
              interests: tidyInterests(data.interests),
            }
          : null;
        return { error, value };
      }),

    /** No row changed means the session has ended elsewhere (the database checks it): signed out. */
    renameAccount: async (userId: string, displayName: string): Promise<Result> => {
      const renamed = await attempt(async () => {
        const { data, error } = await client
          .from('accounts')
          .update({ display_name: displayName })
          .eq('id', userId)
          .select('id');
        return { error, value: data?.length ?? 0 };
      });
      if (!renamed.ok) return renamed;
      return renamed.value > 0 ? ok(undefined) : fail('signed-out');
    },

    /**
     * Saves what the organiser likes to do (an empty list: skipped). The database keeps only values on
     * its list, each once, and needs a session that still exists, like renaming.
     */
    setInterests: (interests: readonly InterestId[]): Promise<Result> =>
      attempt(async () => {
        const { error } = await client.rpc('set_my_interests', { interests: [...interests] });
        return { error, value: undefined };
      }),

    /**
     * Deletes the account after checking the password again: the database only deletes within 5
     * minutes of a password sign-in. Then forgets the session on this phone.
     */
    deleteAccount: async (password: string): Promise<Result> => {
      const { data } = await auth.getSession();
      const user = data.session?.user;
      const email = user?.email;
      if (!email) return fail('signed-out');
      const signedIn = await attempt(async () => ({
        error: (await auth.signInWithPassword({ email, password })).error,
        value: undefined,
      }));
      if (!signedIn.ok) return signedIn;
      return deleteNow(user);
    },

    /**
     * Deletes the account after a new Google sign-in with the Google account this Metz account
     * signs in with: another Google account is refused before anything is sent to Supabase, so it
     * can't sign in to, or start, another account here.
     */
    deleteAccountWithGoogle: async (): Promise<Result> => {
      const current = await attempt(async () => {
        const { data, error } = await auth.getUser();
        return { error, value: data?.user ?? null };
      });
      if (!current.ok) return current;
      const user = current.value;
      if (!user) return fail('signed-out');
      const mine = googleIdsOf(user);
      if (mine.length === 0) return fail('confirm-password-first');
      const signedIn = await googleSignIn((googleId) => mine.includes(googleId));
      if (!signedIn.ok) return signedIn;
      // Checked again with the new session: still the same person.
      if ((await signedInUser())?.id !== user.id) {
        await forgetHere();
        return fail('signed-out');
      }
      return deleteNow(user);
    },

    /**
     * Signs out everywhere. If the server can't be reached, still forgets the session on this phone,
     * so "Log out" logs out here. Fails only if the phone's secure storage refuses to forget it.
     */
    signOut: async (): Promise<Result> => {
      // Who was signed in, to forget Google's copy afterwards (only where there is Google sign-in).
      const user = google ? await signedInUser() : undefined;
      const everywhere = await attempt(async () => ({
        error: (await auth.signOut()).error,
        value: undefined,
      }));
      const out = everywhere.ok || (await forgetHere());
      if (!out) return fail('unknown');
      await forgetGoogle(user);
      return ok(undefined);
    },
  };
}

export type AccountApi = ReturnType<typeof createAccountApi>;
