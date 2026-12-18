// The sign-up draft: what the sign-up steps were told (email, password, name, date of birth), kept in
// memory only (never saved; closing the app forgets it) until the emailed code confirms the email.
// "Finish signing up" may use it only when the code step of this same sign-up is confirming that
// email: never after a Google sign-in, a log in or a log out, which all forget it first. Without this,
// someone who stopped at the code step on a shared phone could leave their name, date of birth and
// terms acceptance for the next person who signs in with that email.
import type { AccountApi } from './api';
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
  /** The code step, right before checking the code: from now on "Finish signing up" may use it. */
  confirming: (draft: SignUpDraft) => void;
  /** "Finish signing up": the draft, only if the code step is confirming this same email. */
  confirmedFor: (email: string) => SignUpDraft | null;
  /** The code step closes: forgets the draft, unless the code step is confirming it. */
  dropUnconfirmed: () => void;
  clear: () => void;
};

export function createDraftBox(): DraftBox {
  let kept: { draft: SignUpDraft; confirming: boolean } | null = null;
  return {
    set: (draft) => {
      kept = draft ? { draft, confirming: false } : null;
    },
    get: () => kept?.draft ?? null,
    confirming: (draft) => {
      kept = { draft, confirming: true };
    },
    confirmedFor: (email) =>
      kept?.confirming && kept.draft.email.toLowerCase() === email.toLowerCase()
        ? kept.draft
        : null,
    dropUnconfirmed: () => {
      if (!kept?.confirming) kept = null;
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
  };
}
