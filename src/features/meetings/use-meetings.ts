// The organiser's meetings for the main screen, loaded each time it shows. Map points are set by the
// organiser in New meeting and Edit meeting (since 18 December), never looked up from here.
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { listMeetings, type Meeting, type Problem } from './api';

export function useMeetings(enabled: boolean) {
  const [meetings, setMeetings] = useState<Meeting[] | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!enabled) return;
      let live = true;
      void listMeetings().then((result) => {
        if (!live) return;
        if (!result.ok) return setProblem(result.problem);
        setProblem(null);
        setMeetings(result.value);
      });
      return () => {
        live = false;
      };
    }, [enabled]),
  );

  return { meetings, problem };
}
