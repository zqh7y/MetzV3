// What the signed-out step screens have been told so far: signing up (email, date of birth,
// password, name) and resetting a password (email, then the code). Only in memory, only while the
// signed-out screens are open: signing in, closing the app or reloading the page forgets it all, and
// each step then sends the person back to the start. Coming back to the first screen forgets every
// answer after the email (restartSignUp), so an abandoned sign-up never fills in the next person's
// on a shared phone; the password step never fills in the password at all. A reset's code is
// forgotten as soon as its last step closes, or the first screen or log-in shows (forgetResetCode),
// so nobody can come back to that step later and set a new password with it. Nothing here leaves the
// phone until the last step sends it.
import { createContext, type ReactNode, use, useCallback, useMemo, useState } from 'react';

import type { CalendarDate } from './rules';

export type SignUpSoFar = {
  email?: string;
  birthDate?: CalendarDate;
  password?: string;
  displayName?: string;
};

export type ResetSoFar = {
  email?: string;
  code?: string;
  /** The new-password step found the code wrong or expired: the code step says so. */
  codeRefused?: boolean;
};

type Flow = {
  signUp: SignUpSoFar;
  setSignUp: (change: SignUpSoFar) => void;
  /** Forgets everything the sign-up steps were told: after an age refusal. */
  clearSignUp: () => void;
  /** The first screen shows again: forgets the answers after the email. */
  restartSignUp: () => void;
  reset: ResetSoFar;
  setReset: (change: ResetSoFar) => void;
  /** A reset's last step closed, or the first screen or log-in shows: forgets the typed code. */
  forgetResetCode: () => void;
};

const FlowContext = createContext<Flow | null>(null);

export function SignUpFlowProvider({ children }: { children: ReactNode }) {
  const [signUp, setSignUpState] = useState<SignUpSoFar>({});
  const [reset, setResetState] = useState<ResetSoFar>({});

  // The same functions for as long as the screens are open: screens call them from focus effects,
  // which would otherwise run (and forget) again at every change.
  const setSignUp = useCallback(
    (change: SignUpSoFar) => setSignUpState((now) => ({ ...now, ...change })),
    [],
  );
  const clearSignUp = useCallback(() => setSignUpState({}), []);
  const restartSignUp = useCallback(() => setSignUpState(restartedSignUp), []);
  const setReset = useCallback(
    (change: ResetSoFar) => setResetState((now) => ({ ...now, ...change })),
    [],
  );
  const forgetResetCode = useCallback(() => setResetState(withoutResetCode), []);

  const value = useMemo<Flow>(
    () => ({ signUp, setSignUp, clearSignUp, restartSignUp, reset, setReset, forgetResetCode }),
    [signUp, setSignUp, clearSignUp, restartSignUp, reset, setReset, forgetResetCode],
  );

  return <FlowContext value={value}>{children}</FlowContext>;
}

/** Whether the sign-up holds anything after the email. */
export function laterAnswers(soFar: SignUpSoFar): boolean {
  return (
    soFar.birthDate !== undefined || soFar.password !== undefined || soFar.displayName !== undefined
  );
}

/**
 * The sign-up after the first screen shows again: only the email. The same object when there is
 * nothing to forget, so calling it whenever the screen shows changes nothing then.
 */
export function restartedSignUp(now: SignUpSoFar): SignUpSoFar {
  return laterAnswers(now) ? { email: now.email } : now;
}

/** The reset without its code: the email stays. The same object when there is no code. */
export function withoutResetCode(now: ResetSoFar): ResetSoFar {
  return now.code === undefined ? now : { ...now, code: undefined };
}

export function useSignUpFlow(): Flow {
  const flow = use(FlowContext);
  if (!flow) throw new Error('useSignUpFlow must be used inside SignUpFlowProvider');
  return flow;
}
