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
  const { date, time } = instantToLocal(new Date(startsAt), timeZone);
  const [year, month, day] = date.split('-').map(Number);
  const weekday = DAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${weekday} ${day} ${MONTHS[month - 1]}, ${time}`;
}

/** Upcoming until a day after it starts (when its page closes), then past. */
export function isUpcoming(startsAt: string, now = Date.now()): boolean {
  return new Date(startsAt).getTime() > now - 24 * 60 * 60 * 1000;
}

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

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
