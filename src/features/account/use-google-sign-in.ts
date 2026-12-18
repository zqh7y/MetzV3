// "Sign in with Google" on the signed-out screens: whether to show it, whether it is busy, and the
// words to show when it fails. On success the account watcher moves on by itself: to the account, or
// to "Finish signing up" for a new one.
import { useState } from 'react';

import { useAccount } from './AccountProvider';
import { accountErrorText } from './messages';
import type { CalendarDate } from './rules';
import { useRefusal } from './use-refusal';

/**
 * Google is offered only where this build and phone have it, and only once the phone is known not
 * to remember an under-16 refusal: a Google sign-in would send the person's email (and Google's
 * details) to Supabase before any question about their age.
 */
export function offersGoogle(
  hasGoogle: boolean,
  refusal: { checked: boolean; until: CalendarDate | null },
): boolean {
  return hasGoogle && refusal.checked && refusal.until === null;
}

export function useGoogleSignIn() {
  const { api } = useAccount();
  const refusal = useRefusal();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  return {
    /** False on the web and iOS, in a build without a Google client ID, and after a refusal. */
    available: offersGoogle(api.hasGoogle, refusal),
    busy,
    failure,
    start: async () => {
      setFailure(null);
      setBusy(true);
      const result = await api.signInWithGoogle();
      setBusy(false);
      // Closing Google's sheet is a choice, not a failure: nothing to say.
      if (!result.ok && result.error !== 'google-cancelled') {
        setFailure(accountErrorText[result.error]);
      }
    },
  };
}
