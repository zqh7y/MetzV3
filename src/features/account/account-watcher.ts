// Follows the login session and the account behind it, so the screens always know which of these
// the person is in. It follows Supabase's session events rather than reading the session once: a
// session missing at start can appear a moment later (the Keychain or Keystore not ready yet).
import type { Session, SupabaseClient } from '@supabase/supabase-js';

import type { Account, AccountApi } from './api';

/**
 * How the person proved who they are for this session: the methods in the access token's "amr" claim
 * ("password", "oauth" for Google, "otp" for an emailed code). Read without checking the token's
 * signature, which the server checks on every request: this only decides whether the phone counts
 * the session as signed in, never what the server lets it do. A token it can't read has no methods.
 */
export function signInMethods(session: Pick<Session, 'access_token'>): string[] {
  try {
    const part = session.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = part.padEnd(part.length + ((4 - (part.length % 4)) % 4), '=');
    const { amr } = JSON.parse(atob(padded)) as { amr?: unknown };
    if (!Array.isArray(amr)) return [];
    return amr.flatMap((entry: unknown) => {
      const method = typeof entry === 'string' ? entry : (entry as { method?: unknown })?.method;
      return typeof method === 'string' ? [method] : [];
    });
  } catch {
    return [];
  }
}

// Signed in means a session from the password or from Google ("oauth"). A session from an emailed
// code alone doesn't count: the sign-up and password reset steps replace it with a password session
// at once (setPassword in api.ts), because whoever held it could change the password without the
// current one.
const isSignedInSession = (session: Session) =>
  signInMethods(session).some((method) => method === 'password' || method === 'oauth');

type Who = { userId: string; email: string };

/**
 * The ways this account can sign in, from the session's identities: "email" (made with an email and a
 * password) and "google". Only decides which confirmation the account screen offers before deleting;
 * the database decides what it accepts.
 */
export type SignInWays = { password: boolean; google: boolean };

export function signInWaysOf(user: { identities?: { provider: string }[] }): SignInWays {
  const providers = (user.identities ?? []).map((identity) => identity.provider);
  return { password: providers.includes('email'), google: providers.includes('google') };
}

export type AccountState =
  /** Not known yet: the session is still being read from the phone. */
  | { status: 'starting' }
  | { status: 'signed-out' }
  /** Signed in with a confirmed email, but step 2 of signing up (age, terms, name) isn't done. */
  | ({ status: 'needs-account' } & Who)
  | ({ status: 'ready'; account: Account; signsInWith: SignInWays } & Who)
  /** Signed in, but the account couldn't be loaded (no connection). The screen offers to retry. */
  | ({ status: 'unavailable' } & Who);

export function watchAccount(
  client: Pick<SupabaseClient, 'auth'>,
  api: Pick<AccountApi, 'loadAccount'>,
  onChange: (state: AccountState) => void,
) {
  let session: Session | null = null;
  let latest = 0;
  let stopped = false;

  async function load(current: Session | null) {
    const mine = ++latest;
    if (!current || !isSignedInSession(current)) {
      onChange({ status: 'signed-out' });
      return;
    }
    const who: Who = { userId: current.user.id, email: current.user.email ?? '' };
    const result = await api.loadAccount(who.userId);
    // A newer session event, or stop(), came while this one was loading: drop this answer.
    if (stopped || mine !== latest) return;
    if (!result.ok) {
      onChange(
        result.error === 'signed-out'
          ? { status: 'signed-out' }
          : { status: 'unavailable', ...who },
      );
    } else if (result.value) {
      onChange({
        status: 'ready',
        account: result.value,
        signsInWith: signInWaysOf(current.user),
        ...who,
      });
    } else {
      onChange({ status: 'needs-account', ...who });
    }
  }

  const { data } = client.auth.onAuthStateChange((event, next) => {
    const sameUser = session !== null && next !== null && session.user.id === next.user.id;
    session = next;
    // A refreshed token for the same person changes nothing about the account.
    if (event === 'TOKEN_REFRESHED' && sameUser) return;
    // Supabase asks not to call it from inside this callback: load on the next turn.
    setTimeout(() => {
      if (stopped) return;
      // A code session found when the app starts was left by a sign-up or reset that never finished
      // (the app closed in the middle): forget it, on this phone and on the server.
      if (event === 'INITIAL_SESSION' && next && !isSignedInSession(next)) {
        client.auth.signOut({ scope: 'local' }).catch(() => undefined);
      }
      void load(next);
    }, 0);
  });

  return {
    /** Loads the account again: after creating or renaming it, or when the person taps "Try again". */
    refresh: () => load(session),
    stop: () => {
      stopped = true;
      data.subscription.unsubscribe();
    },
  };
}
