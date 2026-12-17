// Everything the account screens ask Supabase to do. Errors come back as a short reason the screens
// turn into words; the server's own message is never shown or logged (it can contain the email).
import type { SupabaseClient } from '@supabase/supabase-js';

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
  | 'account-exists'
  | 'confirm-password-first'
  | 'signed-out'
  | 'offline'
  | 'unknown';

export type Result<T = void> = { ok: true; value: T } | { ok: false; error: AccountError };

export type Account = { displayName: string; termsVersion: string; createdAt: string };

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

export function createAccountApi(client: SupabaseClient) {
  const auth = client.auth;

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

  return {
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
     * worked but the password couldn't be set, the screen keeps the password in memory and calls
     * setPassword again; the code's session alone never counts as signed in (account-watcher.ts).
     */
    confirmEmail: async (email: string, code: string, password: string): Promise<Result> => {
      const confirmed = await attempt(async () => ({
        error: (await auth.verifyOtp({ email, token: code, type: 'email' })).error,
        value: undefined,
      }));
      return confirmed.ok ? setPassword(email, password) : confirmed;
    },

    setPassword,

    signIn: (email: string, password: string) =>
      attempt(async () => ({
        error: (await auth.signInWithPassword({ email, password })).error,
        value: undefined,
      })),

    /** Emails a code to reset the password. The app shows the same thing whether or not the email has an account. */
    requestPasswordReset: (email: string) =>
      attempt(async () => ({
        error: (await auth.resetPasswordForEmail(email)).error,
        value: undefined,
      })),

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
      const confirmed = await attempt(async () => ({
        error: (await auth.verifyOtp({ email, token: code, type: 'recovery' })).error,
        value: undefined,
      }));
      return confirmed.ok ? setPassword(email, newPassword) : confirmed;
    },

    /**
     * Step 2 of signing up: the database checks the age, the terms and the name. Someone under 16 is
     * refused and the database deletes their sign-up at once; the app then forgets the session too.
     */
    createAccount: async (birthDate: string, displayName: string): Promise<Result> => {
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
        await forgetHere();
        return fail('too-young');
      }
      return created.value === 'created' ? ok(undefined) : fail('unknown');
    },

    /** The signed-in person's account, or null if they haven't finished signing up. */
    loadAccount: (userId: string) =>
      attempt(async () => {
        const { data, error } = await client
          .from('accounts')
          .select('display_name, terms_version, created_at')
          .eq('id', userId)
          .maybeSingle();
        const value: Account | null = data
          ? {
              displayName: data.display_name,
              termsVersion: data.terms_version,
              createdAt: data.created_at,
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
     * Deletes the account after checking the password again: the database only deletes within 5
     * minutes of a password sign-in. Then forgets the session on this phone.
     */
    deleteAccount: async (password: string): Promise<Result> => {
      const { data } = await auth.getSession();
      const email = data.session?.user.email;
      if (!email) return fail('signed-out');
      const signedIn = await attempt(async () => ({
        error: (await auth.signInWithPassword({ email, password })).error,
        value: undefined,
      }));
      if (!signedIn.ok) return signedIn;
      const deleted = await attempt(async () => ({
        error: (await client.rpc('delete_my_account')).error,
        value: undefined,
      }));
      if (!deleted.ok) return deleted;
      // The server has already ended every session of the deleted user. The account is gone even if
      // the phone can't forget the session: the database refuses that session from now on.
      await forgetHere();
      return ok(undefined);
    },

    /**
     * Signs out everywhere. If the server can't be reached, still forgets the session on this phone,
     * so "Log out" logs out here. Fails only if the phone's secure storage refuses to forget it.
     */
    signOut: async (): Promise<Result> => {
      const everywhere = await attempt(async () => ({
        error: (await auth.signOut()).error,
        value: undefined,
      }));
      if (everywhere.ok) return everywhere;
      return (await forgetHere()) ? ok(undefined) : fail('unknown');
    },
  };
}

export type AccountApi = ReturnType<typeof createAccountApi>;
