// The meeting form's rules (supabase/functions/_shared/meeting-form.ts), used by the app and the
// server functions, and kept the same as the database's checks.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  cleanAiForm,
  fieldProblem,
  FIELD_LIMITS,
  instantToLocal,
  isDate,
  isKind,
  isPoint,
  KINDS,
  isTime,
  isTimeZone,
  localToInstant,
  NOT_IN_LINE,
  NOT_IN_TEXT,
  tidy,
} from '../../supabase/functions/_shared/meeting-form';

const migration = readFileSync(
  join(__dirname, '../../supabase/migrations/20261218174528_meetings.sql'),
  'utf8',
);
const kindAndPoint = readFileSync(
  join(__dirname, '../../supabase/migrations/20261218230000_meeting_kind_and_point.sql'),
  'utf8',
);

test("the limits are the database's", () => {
  for (const [field, limit] of Object.entries(FIELD_LIMITS)) {
    expect(migration).toContain(
      `meetings_${field}_length check (char_length(${field}) between 1 and ${limit})`,
    );
  }
});

test("the refused characters are the database's", () => {
  expect(migration).toContain(
    `concat(title, place_name, address)\n      !~ '${NOT_IN_LINE.source}'`,
  );
  expect(kindAndPoint).toContain(`coalesce(summary, '')\n      !~ '${NOT_IN_TEXT.source}'`);
});

test("the kinds are the database's", () => {
  expect(kindAndPoint).toContain(`kind in (${KINDS.map((kind) => `'${kind}'`).join(', ')})`);
  expect(isKind('food')).toBe(true);
  expect(isKind('dating')).toBe(false);
  expect(isKind(undefined)).toBe(false);
});

test('a point is both numbers, on the globe', () => {
  expect(isPoint({ lat: 32.01, lng: 34.77 })).toBe(true);
  expect(isPoint({ lat: -90, lng: 180 })).toBe(true);
  expect(isPoint({ lat: 90.5, lng: 0 })).toBe(false);
  expect(isPoint({ lat: 0, lng: 180.5 })).toBe(false);
  expect(isPoint({ lat: Number.POSITIVE_INFINITY, lng: 0 })).toBe(false);
  expect(isPoint({ lat: 32 })).toBe(false);
  expect(isPoint(null)).toBe(false);
});

test('tidy trims the ends and makes Windows line ends plain', () => {
  expect(tidy('\u00a0 Pizza\r\nnight \n')).toBe('Pizza\nnight');
});

test('what a person types is checked like the database checks it', () => {
  expect(fieldProblem('title', '')).toBe('required');
  expect(fieldProblem('place_name', '')).toBeNull();
  expect(fieldProblem('title', '😀'.repeat(80))).toBeNull();
  expect(fieldProblem('title', '😀'.repeat(81))).toBe('too_long');
  expect(fieldProblem('title', 'Free \u202epizza')).toBe('characters');
  expect(fieldProblem('title', 'Two\nlines')).toBe('characters');
  expect(fieldProblem('summary', 'Two\nlines')).toBeNull();
  expect(fieldProblem('summary', 'Tab\there')).toBe('characters');
  // A NUL, which the database can't store at all (so no check of its names it).
  expect(fieldProblem('title', 'Pizza\u0000')).toBe('characters');
  expect(fieldProblem('summary', 'Bring\u0000 a ball')).toBe('characters');
  expect(cleanAiForm({ title: 'Piz\u0000za', summary: 'Bring\u0000 a ball' })).toMatchObject({
    title: 'Pizza',
    summary: 'Bring a ball',
  });
});

test('invisible characters are refused; the joiners emoji and Hebrew typing use are not', () => {
  for (const hidden of ['\u00ad', '\u200b', '\u2060', '\u2064', '\ufeff']) {
    expect(fieldProblem('title', `Free${hidden}pizza`)).toBe('characters');
    expect(fieldProblem('summary', `Bring${hidden}money`)).toBe('characters');
  }
  expect(fieldProblem('title', 'Family 👨\u200d👩\u200d👧 night')).toBeNull();
  expect(fieldProblem('title', 'Pizza \u200fאצל דנה\u200e 19:30')).toBeNull();
});

test('only real dates and times count', () => {
  expect(isDate('2028-02-29')).toBe(true);
  expect(isDate('2026-02-29')).toBe(false);
  expect(isDate('1999-12-31')).toBe(false);
  expect(isDate('2026-1-01')).toBe(false);
  expect(isTime('23:59')).toBe(true);
  expect(isTime('24:00')).toBe(false);
  expect(isTime('7:30')).toBe(false);
});

test('what the AI wrote is cleaned, never trusted', () => {
  const form = cleanAiForm({
    title: 'Line one\nline two',
    date: '2026-13-01',
    time: '19:30',
    place_name: 42,
    address: 'Sokolov 80\u202e, Holon',
    kind: 'sport',
    summary: ` a\n\n\n\nb${'x'.repeat(400)}`,
    description: 'ignored',
  });
  expect(form).toEqual({
    title: 'Line one line two',
    date: '',
    time: '19:30',
    kind: 'sport',
    place_name: '',
    address: 'Sokolov 80, Holon',
    summary: `a\n\nb${'x'.repeat(296)}`,
  });
  expect(cleanAiForm('not an object').title).toBe('');
});

test('time zones are checked', () => {
  expect(isTimeZone('Asia/Jerusalem')).toBe(true);
  expect(isTimeZone('Mars/Olympus')).toBe(false);
  expect(isTimeZone('Asia/Jerusalem; drop')).toBe(false);
  expect(isTimeZone(5)).toBe(false);
});

test('a local time at a place becomes the right instant, and back', () => {
  expect(localToInstant('2026-12-24', '19:30', 'Asia/Jerusalem')?.toISOString()).toBe(
    '2026-12-24T17:30:00.000Z',
  );
  expect(localToInstant('2026-07-01', '19:30', 'Asia/Jerusalem')?.toISOString()).toBe(
    '2026-07-01T16:30:00.000Z',
  );
  // Just after the clocks go forward in New York.
  expect(localToInstant('2026-03-08', '12:00', 'America/New_York')?.toISOString()).toBe(
    '2026-03-08T16:00:00.000Z',
  );
  // Half an hour before Israel's clocks go forward (02:00 on 27 March 2026).
  expect(localToInstant('2026-03-27', '01:30', 'Asia/Jerusalem')?.toISOString()).toBe(
    '2026-03-26T23:30:00.000Z',
  );
  expect(localToInstant('2026-02-30', '12:00', 'UTC')).toBeNull();
  expect(instantToLocal(new Date('2026-12-24T17:30:00Z'), 'Asia/Jerusalem')).toEqual({
    date: '2026-12-24',
    time: '19:30',
  });
  expect(instantToLocal(new Date('2026-07-01T16:30:00Z'), 'Asia/Jerusalem')).toEqual({
    date: '2026-07-01',
    time: '19:30',
  });
});
