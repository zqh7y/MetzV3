// Whether this phone remembers an age refusal (age-refusal.ts), for the sign-up screens.
import { useEffect, useState } from 'react';

import { onRefusal, refusedUntil, rememberRefusal, sixteenthBirthday } from './age-refusal';
import { type CalendarDate, formatDate } from './rules';

/** A date of birth as typed in three fields: day, month and year. */
export type DateParts = { day: string; month: string; year: string };

/** The date typed in the three fields, once checkBirthDate has found it real. */
export function birthDateOf(parts: DateParts): CalendarDate {
  return { day: Number(parts.day), month: Number(parts.month), year: Number(parts.year) };
}

/** "1 March 2031": the date in words, so day and month can't be mixed up. */
export function dateInWords({ year, month, day }: CalendarDate): string {
  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  return `${day} ${months[month - 1] ?? formatDate({ year, month, day })} ${year}`;
}

export function useRefusal() {
  const [state, setState] = useState<{ checked: boolean; until: CalendarDate | null }>({
    checked: false,
    until: null,
  });

  useEffect(() => {
    let current = true;
    const read = () =>
      void refusedUntil().then((until) => {
        if (current) setState({ checked: true, until });
      });
    read();
    const stop = onRefusal(read);
    return () => {
      current = false;
      stop();
    };
  }, []);

  return {
    ...state,
    /** Remembers the refusal and shows it at once, even if the phone's storage refused to keep it. */
    refuse: async (birth: CalendarDate) => {
      setState({ checked: true, until: sixteenthBirthday(birth) });
      await rememberRefusal(birth);
    },
  };
}
