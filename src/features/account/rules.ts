// The rules for signing up and changing an account, checked in the app before anything is sent.
// The database checks the same rules again (supabase/migrations/20261217184648_accounts.sql): these
// are for a quick, clear answer on the phone; those are the ones that can't be skipped. Keep both
// the same.

/**
 * The version of the terms of service and community guidelines shown at sign-up: the date in their
 * "Last updated" line. Must equal private.current_terms_version() in the database
 * (__tests__/features/account/terms-version-test.ts checks the code, the migration and the documents).
 */
export const TERMS_VERSION = '2026-12-17';

export const MINIMUM_AGE = 16;

/** A calendar date with no time zone: the date of birth, or "today" on the phone. */
export type CalendarDate = { year: number; month: number; day: number };

/** Today's date as the phone's clock and time zone see it. */
export function today(now: Date = new Date()): CalendarDate {
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

/** 'YYYY-MM-DD', the form the database takes. */
export function formatDate({ year, month, day }: CalendarDate): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function isRealDate({ year, month, day }: CalendarDate): boolean {
  if (![year, month, day].every(Number.isInteger)) return false;
  if (month < 1 || month > 12 || day < 1) return false;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return day <= daysInMonth;
}

function compare(a: CalendarDate, b: CalendarDate): number {
  return a.year - b.year || a.month - b.month || a.day - b.day;
}

export type BirthDateProblem = 'missing' | 'not-a-date' | 'impossible' | 'too-young';

/**
 * Checks the date of birth typed as three fields. Someone is 16 from their 16th birthday, counted
 * on the phone's own date (the database counts the same way, on the earliest date anywhere).
 */
export function checkBirthDate(
  fields: { day: string; month: string; year: string },
  on: CalendarDate = today(),
): { ok: true; date: string } | { ok: false; problem: BirthDateProblem } {
  const raw = [fields.day, fields.month, fields.year].map((value) => value.trim());
  if (raw.some((value) => value === '')) return { ok: false, problem: 'missing' };
  if (raw.some((value) => !/^\d{1,4}$/.test(value))) return { ok: false, problem: 'not-a-date' };
  const [day, month, year] = raw.map(Number);
  const birth = { year, month, day };
  if (!isRealDate(birth)) return { ok: false, problem: 'not-a-date' };
  if (year < 1900 || compare(birth, on) > 0) return { ok: false, problem: 'impossible' };
  const sixteenthBirthday = { year: year + MINIMUM_AGE, month, day };
  if (compare(sixteenthBirthday, on) > 0) return { ok: false, problem: 'too-young' };
  return { ok: true, date: formatDate(birth) };
}

// Control characters, invisible or direction-changing characters (every default-ignorable one but the
// two variation selectors emoji use), and characters that show as a blank (Unicode's 66 non-characters
// among them): they could disguise what a name says, or make it look empty. The same list as the database's accounts_display_name_plain check
// (a test checks every character against both).
const HIDDEN_CHARACTERS =
  /[\u0001-\u001f\u007f-\u009f\u00ad\u034f\u0600-\u0605\u061c\u06dd\u070f\u0890-\u0891\u08e2\u115f-\u1160\u17b4-\u17b5\u180b-\u180f\u200b-\u200f\u2028-\u202e\u2060-\u206f\u2800\u3164\ue000-\uf8ff\ufdd0-\ufdef\ufe00-\ufe0d\ufeff\uffa0\ufff0-\ufffb\ufffe-\uffff\u{110bd}\u{110cd}\u{13430}-\u{1343f}\u{1bca0}-\u{1bca3}\u{1d173}-\u{1d17a}\u{1fffe}-\u{1ffff}\u{2fffe}-\u{2ffff}\u{3fffe}-\u{3ffff}\u{4fffe}-\u{4ffff}\u{5fffe}-\u{5ffff}\u{6fffe}-\u{6ffff}\u{7fffe}-\u{7ffff}\u{8fffe}-\u{8ffff}\u{9fffe}-\u{9ffff}\u{afffe}-\u{affff}\u{bfffe}-\u{bffff}\u{cfffe}-\u{cffff}\u{dfffe}-\u{dffff}\u{e0000}-\u{e0fff}\u{efffe}-\u{effff}\u{f0000}-\u{10ffff}]/u;

// A combining mark (an accent, a vowel sign, a variation selector) sits on the character before it:
// none at the start, and at most 4 in a row, so marks can't pile up over other text. The same as the
// database's accounts_display_name_marks check (a test compares them).
const MISPLACED_MARKS = /^\p{M}|\p{M}{5}/u;

export const DISPLAY_NAME_MAX = 40;

export type DisplayNameProblem = 'missing' | 'too-long' | 'hidden-characters' | 'misplaced-marks';

/** Trims the name and checks it. Length counts characters as the database does, not UTF-16 units. */
export function checkDisplayName(
  input: string,
): { ok: true; name: string } | { ok: false; problem: DisplayNameProblem } {
  const name = input.trim();
  if (name === '') return { ok: false, problem: 'missing' };
  if (HIDDEN_CHARACTERS.test(name)) return { ok: false, problem: 'hidden-characters' };
  if (MISPLACED_MARKS.test(name)) return { ok: false, problem: 'misplaced-marks' };
  if ([...name].length > DISPLAY_NAME_MAX) return { ok: false, problem: 'too-long' };
  return { ok: true, name };
}

export const PASSWORD_MIN = 10;
// Supabase Auth refuses passwords longer than 72 bytes (what bcrypt reads).
const PASSWORD_MAX_BYTES = 72;

export type PasswordProblem = 'too-short' | 'too-long' | 'needs-letter-and-digit';

/** Supabase Auth's rules for Metz (supabase/config.jsonc): 10 or more, with a letter and a digit. */
export function checkPassword(
  password: string,
): { ok: true } | { ok: false; problem: PasswordProblem } {
  if ([...password].length < PASSWORD_MIN) return { ok: false, problem: 'too-short' };
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) {
    return { ok: false, problem: 'too-long' };
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return { ok: false, problem: 'needs-letter-and-digit' };
  }
  return { ok: true };
}

/** A light check only: the email code proves the address is real. */
export function checkEmail(input: string): { ok: true; email: string } | { ok: false } {
  const email = input.trim();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false };
  return { ok: true, email };
}

/** How many digits the emailed codes have: otp_length in supabase/config.jsonc (a test compares). */
export const CODE_LENGTH = 8;

/** The code from the email, with any spaces the person typed or pasted removed. */
export function checkCode(input: string): { ok: true; code: string } | { ok: false } {
  const code = input.replace(/\s/g, '');
  return new RegExp(`^\\d{${CODE_LENGTH}}$`).test(code) ? { ok: true, code } : { ok: false };
}
