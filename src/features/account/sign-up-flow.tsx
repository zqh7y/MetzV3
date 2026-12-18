// What the signed-out step screens have been told so far: signing up (email, date of birth,
// password, name) and resetting a password (email, then the code). Only in memory, only while the
// signed-out screens are open: signing in, closing the app or reloading the page forgets it all, and
// each step then sends the person back to the start. Nothing here leaves the phone until the last
// step sends it.
import { createContext, type ReactNode, use, useState } from 'react';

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
  reset: ResetSoFar;
  setReset: (change: ResetSoFar) => void;
};

const FlowContext = createContext<Flow | null>(null);

export function SignUpFlowProvider({ children }: { children: ReactNode }) {
  const [signUp, setSignUpState] = useState<SignUpSoFar>({});
  const [reset, setResetState] = useState<ResetSoFar>({});

  const value: Flow = {
    signUp,
    setSignUp: (change) => setSignUpState((now) => ({ ...now, ...change })),
    clearSignUp: () => setSignUpState({}),
    reset,
    setReset: (change) => setResetState((now) => ({ ...now, ...change })),
  };

  return <FlowContext value={value}>{children}</FlowContext>;
}

export function useSignUpFlow(): Flow {
  const flow = use(FlowContext);
  if (!flow) throw new Error('useSignUpFlow must be used inside SignUpFlowProvider');
  return flow;
}
