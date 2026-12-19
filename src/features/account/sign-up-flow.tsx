// What the signed-out step screens have been told so far: signing up (the email, then the name and
// date of birth; the password never waits here, only in the sign-up draft once the code is sent) and
// resetting a password (the email; the code and the new password are typed together on one screen
// and kept only there, so they go when it closes). Only in memory, only while the signed-out screens
// are open: signing in, closing the app or reloading the page forgets it all, and each step then sends
// the person back to the start. Coming back to the first screen forgets every answer after the email
// (restartSignUp), so an abandoned sign-up never fills in the next person's on a shared phone; the
// password is never filled in at all. Nothing here leaves the phone until the last step sends it.
import { createContext, type ReactNode, use, useCallback, useMemo, useState } from 'react';

import type { CalendarDate } from './rules';

export type SignUpSoFar = {
  email?: string;
  birthDate?: CalendarDate;
  displayName?: string;
};

export type ResetSoFar = {
  email?: string;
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

  const value = useMemo<Flow>(
    () => ({ signUp, setSignUp, clearSignUp, restartSignUp, reset, setReset }),
    [signUp, setSignUp, clearSignUp, restartSignUp, reset, setReset],
  );

  return <FlowContext value={value}>{children}</FlowContext>;
}

/** Whether the sign-up holds anything after the email. */
export function laterAnswers(soFar: SignUpSoFar): boolean {
  return soFar.birthDate !== undefined || soFar.displayName !== undefined;
}

/**
 * The sign-up after the first screen shows again: only the email. The same object when there is
 * nothing to forget, so calling it whenever the screen shows changes nothing then.
 */
export function restartedSignUp(now: SignUpSoFar): SignUpSoFar {
  return laterAnswers(now) ? { email: now.email } : now;
}

export function useSignUpFlow(): Flow {
  const flow = use(FlowContext);
  if (!flow) throw new Error('useSignUpFlow must be used inside SignUpFlowProvider');
  return flow;
}
