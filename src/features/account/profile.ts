// The few facts the profile shows (the owner's pick of Gemini's "Minimal Profile Ledger", 19 December):
// the letter in the round mark, the month the account was made, and how many meetings are coming up
// and how many took place in the last 30 days. Meetings are deleted 30 days after they start, so the
// app never counts more than that (the owner's choice: no counter kept in the database).
import { isUpcoming } from '../meetings/when';

/** The profile's line icons, by what they're for (files in assets/images/icons/). */
export const PROFILE_ICONS = { edit: 'pencil', confirm: 'check', interests: 'tag' } as const;

const MONTHS = [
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

/** The name's first letter, as a capital ("dana" → "D"); a whole character, never half of one. */
export function initialOf(name: string): string {
  const first = Array.from(name.trim())[0] ?? '';
  return first.toLocaleUpperCase();
}

/** "December 2026": the month the account was made, on the phone's calendar. */
export function memberSince(createdAt: string): string | null {
  const made = new Date(createdAt);
  if (Number.isNaN(made.getTime())) return null;
  return `${MONTHS[made.getMonth()]} ${made.getFullYear()}`;
}

/**
 * Coming up: the meetings All meetings lists under Upcoming (until a day after they start). Recent:
 * the rest, which the database keeps until 30 days after they start.
 */
export function meetingCounts(
  meetings: readonly { starts_at: string }[],
  now = Date.now(),
): { comingUp: number; recent: number } {
  const comingUp = meetings.filter((m) => isUpcoming(m.starts_at, now)).length;
  return { comingUp, recent: meetings.length - comingUp };
}
