// The organiser's meetings for the main screen, loaded each time it shows. An upcoming meeting with an
// address but no map point yet is sent to the server to find one: a few at a time, and each meeting
// and address only once while the app runs (locateOnce), since every look-up counts against the day's 20.
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { listMeetings, locateOnce, lookedUp, type Meeting, type Problem } from './api';
import { isUpcoming } from './when';

export function useMeetings(enabled: boolean) {
  const [meetings, setMeetings] = useState<Meeting[] | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!enabled) return;
      let live = true;
      void (async () => {
        const result = await listMeetings();
        if (!live) return;
        if (!result.ok) return setProblem(result.problem);
        setProblem(null);
        setMeetings(result.value);
        const missing = result.value
          .filter((m) => m.address && m.lat === null && isUpcoming(m.starts_at))
          .filter((m) => !lookedUp(m.id, m.address!))
          .slice(0, 3);
        let found = false;
        for (const m of missing) found = (await locateOnce(m.id, m.address!)) || found;
        if (found && live) {
          const again = await listMeetings();
          if (live && again.ok) setMeetings(again.value);
        }
      })();
      return () => {
        live = false;
      };
    }, [enabled]),
  );

  return { meetings, problem };
}
