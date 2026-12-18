// What the top of the main screen says at a given moment, by the phone's own clock: "Good morning",
// "Good afternoon" or "Good evening", and the date ("Friday · 18 December"). Nothing is sent
// anywhere; the screen works these out again each time it shows.

// Morning from 5:00, afternoon from 12:00, evening from 18:00 until 4:59.
const MORNING = 5;
const AFTERNOON = 12;
const EVENING = 18;

export function helloFor(now: Date): string {
  const hour = now.getHours();
  if (hour >= MORNING && hour < AFTERNOON) return 'Good morning';
  if (hour >= AFTERNOON && hour < EVENING) return 'Good afternoon';
  return 'Good evening';
}

// The app is in English for now, with the day before the month, as in Israel.
const LOCALE = 'en-GB';

export function dayLine(now: Date): string {
  const weekday = now.toLocaleDateString(LOCALE, { weekday: 'long' });
  const dayMonth = now.toLocaleDateString(LOCALE, { day: 'numeric', month: 'long' });
  return `${weekday} · ${dayMonth}`;
}
