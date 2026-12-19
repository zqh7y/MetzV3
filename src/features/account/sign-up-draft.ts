// The sign-up draft: what the sign-up steps were told (email, password, name, date of birth), kept in
// memory only (never saved; closing the app forgets it) until the emailed code confirms the email.
// "Finish signing up" may use it only when the code step of this same sign-up is confirming that
// email: never after a Google sign-in, a log in, a log out or a password reset, which all forget it
// first, nor once the session ends some other way (forgetsDraft). Without this, someone who stopped at
// the code step on a shared phone could leave their name, date of birth and terms acceptance for the
// next person who signs in with that email.
import type { AccountApi } from './api';
import type { AccountState } from './account-watcher';
import type { CalendarDate } from './rules';

export type SignUpDraft = {
  email: string;
  password: string;
  displayName: string;
  birthDate: CalendarDate;
};

export type DraftBox = {
  /** The name step keeps what was typed (not usable yet); null forgets it. */
  set: (draft: SignUpDraft | null) => void;
  /** The code step reads it when it opens. */
  get: () => SignUpDraft | null;
  /**
   * The code step, right before checking the code: from now on "Finish signing up" may use it. Kept
   * without the password, which the code step has its own copy of and "Finish signing up" never needs.
   */
  confirming: (draft: SignUpDraft) => void;
  /** "Finish signing up": the draft, only if the code step is confirming this same email. */
  confirmedFor: (email: string) => SignUpDraft | null;
  /** The code step closes: forgets the draft, unless the code step is confirming it. */
  dropUnconfirmed: () => void;
  /**
   * The code check failed: the draft is unusable again. Kept for another try while the code step is
   * open; forgotten if it closed while the code was being checked (nothing would forget it later).
   */
  checkFailed: (draft: SignUpDraft, stepOpen: boolean) => void;
  clear: () => void;
};

/** The draft, only if it was typed for this email (the case of the letters doesn't count). */
export function draftFor(draft: SignUpDraft | null, email: string): SignUpDraft | null {
  return draft && draft.email.toLowerCase() === email.toLowerCase() ? draft : null;
}

/** What the draft's keeper watches of the account state: its status, and who is signed in. */
export type SeenState = { status: AccountState['status']; userId: string | null };

export function seenState(state: AccountState): SeenState {
  return { status: state.status, userId: 'userId' in state ? state.userId : null };
}

/**
 * Whether the account state changing from `before` to `now` forgets the draft: once there is an
 * account, when a session ends any way other than "Log out" (another web tab logging out, a refresh
 * the server refuses), and when someone else is signed in (another web tab). A code session never
 * counts as signed in, so the sign-up's own steps stay "signed-out" until the password session starts.
 */
export function forgetsDraft(beforeState: AccountState, nowState: AccountState): boolean {
  // Whole states, not their parts: a caller can't leave out who is signed in.
  const before = seenState(beforeState);
  const now = seenState(nowState);
  if (now.status === 'ready') return true;
  if (before.userId !== null && now.userId !== null && before.userId !== now.userId) return true;
  return (
    now.status === 'signed-out' &&
    (before.status === 'needs-account' || before.status === 'unavailable')
  );
}

export function createDraftBox(): DraftBox {
  let kept: { draft: SignUpDraft; confirming: boolean } | null = null;
  return {
    set: (draft) => {
      kept = draft ? { draft, confirming: false } : null;
    },
    get: () => kept?.draft ?? null,
    confirming: (draft) => {
      kept = { draft: { ...draft, password: '' }, confirming: true };
    },
    confirmedFor: (email) => (kept?.confirming ? draftFor(kept.draft, email) : null),
    dropUnconfirmed: () => {
      if (!kept?.confirming) kept = null;
    },
    checkFailed: (draft, stepOpen) => {
      kept = stepOpen ? { draft, confirming: false } : null;
    },
    clear: () => {
      kept = null;
    },
  };
}

/** The account calls, with every other way of signing in or out forgetting the draft first. */
export function forgettingDraft(api: AccountApi, box: DraftBox): AccountApi {
  return {
    ...api,
    signIn: (email, password) => {
      box.clear();
      return api.signIn(email, password);
    },
    signInWithGoogle: () => {
      box.clear();
      return api.signInWithGoogle();
    },
    signOut: () => {
      box.clear();
      return api.signOut();
    },
    confirmPasswordReset: (email, code, newPassword) => {
      box.clear();
      return api.confirmPasswordReset(email, code, newPassword);
    },
  };
}
