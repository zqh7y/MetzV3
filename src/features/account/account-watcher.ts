// Follows the login session and the account behind it, so the screens always know which of these
// the person is in. It follows Supabase's session events rather than reading the session once: a
// session missing at start can appear a moment later (the Keychain or Keystore not ready yet).
import type { Session, SupabaseClient } from '@supabase/supabase-js';

import type { Account, AccountApi } from './api';

/**
 * How the person proved who they are for this session: the methods in the access token's "amr" claim
 * ("password", "otp" for an emailed code). Read without checking the token's signature, which the
 * server checks on every request: this only ever decides to forget a session, never to trust one.
 * A token it can't read has no methods.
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

// A session from an emailed code alone doesn't count as signed in: the sign-up and password reset
// steps replace it with a password session at once (setPassword in api.ts), because whoever held it
// could change the password without the current one.
const isPasswordSession = (session: Session) => signInMethods(session).includes('password');

type Who = { userId: string; email: string };

export type AccountState =
  /** Not known yet: the session is still being read from the phone. */
  | { status: 'starting' }
  | { status: 'signed-out' }
  /** Signed in with a confirmed email, but step 2 of signing up (age, terms, name) isn't done. */
  | ({ status: 'needs-account' } & Who)
  | ({ status: 'ready'; account: Account } & Who)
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
    if (!current || !isPasswordSession(current)) {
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
      onChange({ status: 'ready', account: result.value, ...who });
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
      if (event === 'INITIAL_SESSION' && next && !isPasswordSession(next)) {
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
