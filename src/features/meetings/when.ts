// How a meeting's time reads: in the place's own time zone, as the organiser meant it.
import { instantToLocal } from '../../../supabase/functions/_shared/meeting-form.ts';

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
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** "Thursday 24 December, 19:30". */
export function describeWhen(startsAt: string, timeZone: string): string {
  const { day, time } = whenParts(startsAt, timeZone);
  return `${day}, ${time}`;
}

/** The two halves of a start for the main screen's ticket: "19:30" and "Thursday 24 December". */
export function whenParts(startsAt: string, timeZone: string): { time: string; day: string } {
  const { date, time } = instantToLocal(new Date(startsAt), timeZone);
  return { time, day: dayOf(date) ?? date };
}

/**
 * A calendar date (YYYY-MM-DD) as its day: "Thursday 24 December". Null for anything that isn't a
 * real date, so a half-typed one says nothing.
 */
export function dayOf(date: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const at = new Date(Date.UTC(year, month - 1, day));
  if (at.getUTCFullYear() !== year || at.getUTCMonth() !== month - 1 || at.getUTCDate() !== day)
    return null;
  return `${DAYS[at.getUTCDay()]} ${day} ${MONTHS[month - 1]}`;
}

/** Upcoming until a day after it starts (when its page closes), then past. */
export function isUpcoming(startsAt: string, now = Date.now()): boolean {
  return new Date(startsAt).getTime() > now - 24 * 60 * 60 * 1000;
}

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

/** How long the main screen shows a meeting as happening now, from its start (the owner's pick of 18 December). */
export const LIVE_FOR = 3 * HOUR;

/** Whether a meeting is happening now: it has started, less than LIVE_FOR ago (meetings have no end time). */
export function isLive(startsAt: string, now = Date.now()): boolean {
  const since = now - new Date(startsAt).getTime();
  return since >= 0 && since < LIVE_FOR;
}

/** When isLive next changes for a meeting (its start, or LIVE_FOR after it), or null once it never will. */
export function nextLiveChange(startsAt: string, now = Date.now()): number | null {
  const start = new Date(startsAt).getTime();
  if (now < start) return start;
  if (now < start + LIVE_FOR) return start + LIVE_FOR;
  return null;
}

/** The soonest nextLiveChange of several meetings, or null once none will change. */
export function soonestLiveChange(startsAts: readonly string[], now = Date.now()): number | null {
  let soonest: number | null = null;
  for (const startsAt of startsAts) {
    const next = nextLiveChange(startsAt, now);
    if (next !== null && (soonest === null || next < soonest)) soonest = next;
  }
  return soonest;
}

/**
 * The meeting for the main screen's "Next up", from the upcoming ones in order of start: the first
 * that is happening now or hasn't started, so a second meeting the same day gets its turn once the
 * first is past LIVE_FOR; with none, the first (it started, under a day ago).
 */
export function pickNextUp<T extends { starts_at: string }>(
  upcoming: readonly T[],
  now = Date.now(),
): T | undefined {
  return upcoming.find((m) => now < new Date(m.starts_at).getTime() + LIVE_FOR) ?? upcoming[0];
}

/** Days from one local date ("2027-01-10") to another, as on a calendar. */
function calendarDays(from: string, to: string): number {
  const day = (date: string) => {
    const [y, m, d] = date.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((day(to) - day(from)) / (24 * HOUR));
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * How soon a meeting starts, for the main screen's "Next up": "in 25 min", "in 3 hours", "tomorrow",
 * "in 4 days", "in 2 weeks", "in 3 months", or "started". Days are counted on the calendar of the
 * meeting's own time zone, so 23:00 on a Thursday to 10:00 on the Friday is "tomorrow".
 */
export function countdown(startsAt: string, timeZone: string, now = Date.now()): string {
  const start = new Date(startsAt).getTime();
  const left = start - now;
  if (left <= 0) return 'started';
  if (left < HOUR) return `in ${Math.ceil(left / MINUTE)} min`;
  const days = calendarDays(
    instantToLocal(new Date(now), timeZone).date,
    instantToLocal(new Date(start), timeZone).date,
  );
  if (days === 0 || left < 6 * HOUR) return `in ${plural(Math.floor(left / HOUR), 'hour')}`;
  if (days === 1) return 'tomorrow';
  if (days < 7) return `in ${days} days`;
  if (days < 30) return `in ${plural(Math.floor(days / 7), 'week')}`;
  return `in ${plural(Math.floor(days / 30), 'month')}`;
}

const pad = (n: number) => String(n).padStart(2, '0');
const isoOf = (at: Date) =>
  `${at.getUTCFullYear()}-${pad(at.getUTCMonth() + 1)}-${pad(at.getUTCDate())}`;

/**
 * The date a day and month typed without a year stand for: the next time that day comes, today
 * included ("2026-12-18" today, then "25" "12" is "2026-12-25" and "10" "1" is "2027-01-10"). A day
 * that doesn't come in the next two years (31 February) gives ''.
 */
export function nextDate(day: string, month: string, today: string): string {
  const d = Number(day);
  const m = Number(month);
  if (!/^\d{1,2}$/.test(day) || !/^\d{1,2}$/.test(month) || d < 1 || m < 1 || m > 12) return '';
  const year = Number(today.slice(0, 4));
  for (const y of [year, year + 1, year + 2]) {
    const at = new Date(Date.UTC(y, m - 1, d));
    if (at.getUTCMonth() !== m - 1 || at.getUTCDate() !== d) continue;
    const date = isoOf(at);
    if (date >= today) return date;
  }
  return '';
}

/**
 * The days to pick with one tap, from today's date at the meeting's place: Today, Tomorrow, and the
 * first weekend after tomorrow, Friday and Saturday (the weekend in Israel, where Metz starts), or
 * only its Saturday when tomorrow is the Friday.
 */
export function quickDays(today: string): { label: string; date: string }[] {
  const [y, m, d] = today.split('-').map(Number);
  const on = (i: number) => new Date(Date.UTC(y, m - 1, d + i));
  const days = [
    { label: 'Today', date: isoOf(on(0)) },
    { label: 'Tomorrow', date: isoOf(on(1)) },
  ];
  for (let i = 2; i < 9; i++) {
    const weekday = on(i).getUTCDay();
    if (weekday === 5) days.push({ label: 'Friday', date: isoOf(on(i)) });
    if (weekday === 5 || weekday === 6) {
      days.push({ label: 'Saturday', date: isoOf(on(weekday === 5 ? i + 1 : i)) });
      break;
    }
  }
  return days;
}
