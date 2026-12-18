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
