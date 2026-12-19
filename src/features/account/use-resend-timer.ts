// "Send a new code" waits a minute after each code: Supabase sends at most one email a minute to an
// address (supabase/config.jsonc), so an earlier tap would only fail. The screen counts down instead.
import { useEffect, useState } from 'react';

import type { Result } from './api';

/** How long Supabase makes an address wait between two emails, in seconds. */
export const RESEND_GAP_SECONDS = 60;

/** Whole seconds left before another code can be sent: never below 0. */
export function secondsLeft(sentAt: number, now: number, gap = RESEND_GAP_SECONDS): number {
  return Math.max(0, Math.ceil((sentAt + gap * 1000 - now) / 1000));
}

/**
 * The resend button's words: "Send a new code", or while it waits "Send a new code in 0:42" (minutes
 * and seconds, as Gemini's drawing of the code screen shows it).
 */
export function resendLabel(wait: number): string {
  if (wait <= 0) return 'Send a new code';
  const seconds = String(wait % 60).padStart(2, '0');
  return `Send a new code in ${Math.floor(wait / 60)}:${seconds}`;
}

/** The code screens open just after a code was sent, so the wait starts at once. */
export function useResendTimer() {
  const [sentAt, setSentAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const wait = secondsLeft(sentAt, now);

  useEffect(() => {
    if (wait === 0) return;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [wait]);

  return {
    wait,
    busy,
    /** Sends a new code; the wait starts again only if it was sent. */
    run: async <T>(send: () => Promise<Result<T>>): Promise<Result<T>> => {
      setBusy(true);
      const result = await send();
      setBusy(false);
      if (result.ok) {
        const sent = Date.now();
        setSentAt(sent);
        setNow(sent);
      }
      return result;
    },
  };
}
