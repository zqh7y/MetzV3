// The meeting form's rules, shared by the server functions (Deno) and the app (imported from
// src/features/meetings). Pure TypeScript with no imports, so both can use it. The database checks the
// same limits again (supabase/migrations/20261218174528_meetings.sql and
// 20261218230000_meeting_kind_and_point.sql); these are for the person's convenience and to clean what
// the AI writes.

export const FIELD_LIMITS = {
  title: 80,
  place_name: 100,
  address: 200,
  summary: 300,
} as const;

export type TextField = keyof typeof FIELD_LIMITS;
export const TEXT_FIELDS = Object.keys(FIELD_LIMITS) as TextField[];
// Fields that may hold line breaks.
export const MULTILINE_FIELDS: readonly TextField[] = ['summary'];

// What kind of meeting it is: the database's meetings_kind check. The app gives each a name and an
// emoji (src/features/meetings/kinds.ts).
export const KINDS = [
  'food',
  'sport',
  'study',
  'party',
  'games',
  'outdoors',
  'movies',
  'other',
] as const;
export type Kind = (typeof KINDS)[number];

export function isKind(value: unknown): value is Kind {
  return typeof value === 'string' && (KINDS as readonly string[]).includes(value);
}

export type MeetingForm = Record<TextField, string> & {
  // The local date and time at the place, "2026-12-24" and "19:30"; empty when not known yet.
  date: string;
  time: string;
  kind: Kind;
};

export const EMPTY_FORM: MeetingForm = {
  title: '',
  date: '',
  time: '',
  kind: 'other',
  place_name: '',
  address: '',
  summary: '',
};

/** A point on the map, as the database takes it: both numbers, on the globe. */
export type Point = { lat: number; lng: number };

export function isPoint(value: unknown): value is Point {
  if (typeof value !== 'object' || value === null) return false;
  const { lat, lng } = value as Record<string, unknown>;
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    // Also refuses NaN and the infinities: neither is ever <= 90.
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}

export const SENTENCE_MAX = 500;

// The spaces JavaScript's trim() removes, as the database's private.tidy() lists them.
const EDGE_SPACES =
  /^[\t\n\u000b\f\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]+|[\t\n\u000b\f\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]+$/g;
// What the database refuses (meetings_lines_plain and meetings_texts_plain): control characters,
// the characters that turn the direction of the text around, and invisible ones that could hide in a
// word or a link. Line breaks only in longer texts.
export const NOT_IN_LINE =
  /[\u0001-\u001f\u007f-\u009f\u00ad\u200b\u2028\u2029\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff]/;
export const NOT_IN_TEXT =
  /[\u0001-\u0009\u000b-\u001f\u007f-\u009f\u00ad\u200b\u2028\u2029\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff]/;

/**
 * NUL, which Postgres can't store in text at all, so no check of the database names it: a save with
 * one fails with a confusing error. Refused or dropped here, with the characters above.
 */
export const NUL = '\u0000';

/** Trims the ends and makes Windows line ends plain, as the database does. */
export function tidy(value: string): string {
  return value.replace(/\r\n/g, '\n').replace(EDGE_SPACES, '');
}

/** Characters, as the database counts them (code points, not UTF-16 units). */
export function length(value: string): number {
  return Array.from(value).length;
}

/** Why a field the person typed can't be saved, or null. Expects a tidied value. */
export function fieldProblem(
  field: TextField,
  value: string,
): 'required' | 'too_long' | 'characters' | null {
  if (field === 'title' && value === '') return 'required';
  if (length(value) > FIELD_LIMITS[field]) return 'too_long';
  const forbidden = MULTILINE_FIELDS.includes(field) ? NOT_IN_TEXT : NOT_IN_LINE;
  return forbidden.test(value) || value.includes(NUL) ? 'characters' : null;
}

export function isDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    year >= 2000 &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function isTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

/**
 * Makes what the AI wrote safe to show and save: strings only, tidied, forbidden characters dropped,
 * line breaks only where allowed, cut to each field's length, a date or time only when it's real, and
 * a kind only when it's one of the 8 ("other" otherwise). Anything else becomes empty, for the person
 * to fill in.
 */
export function cleanAiForm(raw: unknown): MeetingForm {
  const source = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const form: MeetingForm = { ...EMPTY_FORM };
  for (const field of TEXT_FIELDS) {
    const value = typeof source[field] === 'string' ? (source[field] as string) : '';
    const multiline = MULTILINE_FIELDS.includes(field);
    let text = tidy(value).replace(multiline ? /\n{3,}/g : /\n+/g, multiline ? '\n\n' : ' ');
    text = Array.from(text)
      .filter((c) => c !== NUL && !(multiline ? NOT_IN_TEXT : NOT_IN_LINE).test(c))
      .join('');
    form[field] = tidy(Array.from(text).slice(0, FIELD_LIMITS[field]).join(''));
  }
  const date = typeof source.date === 'string' ? source.date.trim() : '';
  const time = typeof source.time === 'string' ? source.time.trim() : '';
  form.date = isDate(date) ? date : '';
  form.time = isTime(time) ? time : '';
  form.kind = isKind(source.kind) ? source.kind : 'other';
  return form;
}

/** A form sent to the server to edit by sentence: the same cleaning, never trusted as it came. */
export const cleanForm = cleanAiForm;

/** Whether a time zone name is one this system knows (an IANA name such as "Asia/Jerusalem"). */
export function isTimeZone(value: unknown): value is string {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_+/-]{1,64}$/.test(value)) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

// The time zone's offset from UTC at an instant, in milliseconds.
function offsetAt(instant: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(instant));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  );
  return asUtc - Math.floor(instant / 1000) * 1000;
}

/** The instant of a local date and time at a place ("2026-12-24", "19:30", "Asia/Jerusalem"). */
export function localToInstant(date: string, time: string, timeZone: string): Date | null {
  if (!isDate(date) || !isTime(time) || !isTimeZone(timeZone)) return null;
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const wall = Date.UTC(year, month - 1, day, hour, minute);
  // Two rounds find the offset in force at that wall time, also next to a clock change.
  let instant = wall - offsetAt(wall, timeZone);
  instant = wall - offsetAt(instant, timeZone);
  return new Date(instant);
}

/** The local date and time at a place of an instant. */
export function instantToLocal(instant: Date, timeZone: string): { date: string; time: string } {
  const local = new Date(instant.getTime() + offsetAt(instant.getTime(), timeZone));
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    date: `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}`,
    time: `${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}`,
  };
}
