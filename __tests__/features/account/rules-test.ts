import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  CODE_LENGTH,
  checkBirthDate,
  checkCode,
  checkDisplayName,
  checkEmail,
  checkPassword,
  formatDate,
  PASSWORD_MIN,
  today,
} from '../../../src/features/account/rules';

const on = { year: 2026, month: 12, day: 17 };
const born = (day: string, month: string, year: string) => checkBirthDate({ day, month, year }, on);

describe('checkBirthDate', () => {
  test('16 from the 16th birthday, not a day before', () => {
    expect(born('17', '12', '2010')).toEqual({ ok: true, date: '2010-12-17' });
    expect(born('18', '12', '2010')).toEqual({ ok: false, problem: 'too-young' });
    expect(born('1', '1', '2011')).toEqual({ ok: false, problem: 'too-young' });
    expect(born('16', '12', '2010')).toEqual({ ok: true, date: '2010-12-16' });
    expect(born('3', '7', '1985')).toEqual({ ok: true, date: '1985-07-03' });
  });

  test('born on 29 February', () => {
    expect(
      checkBirthDate({ day: '29', month: '2', year: '2012' }, { year: 2028, month: 2, day: 28 }),
    ).toEqual({ ok: false, problem: 'too-young' });
    expect(
      checkBirthDate({ day: '29', month: '2', year: '2012' }, { year: 2028, month: 2, day: 29 }),
    ).toEqual({ ok: true, date: '2012-02-29' });
  });

  test('refuses what is not a date', () => {
    expect(born('', '12', '2000')).toEqual({ ok: false, problem: 'missing' });
    expect(born('1', ' ', '2000')).toEqual({ ok: false, problem: 'missing' });
    expect(born('31', '4', '2000')).toEqual({ ok: false, problem: 'not-a-date' });
    expect(born('29', '2', '2001')).toEqual({ ok: false, problem: 'not-a-date' });
    expect(born('0', '1', '2000')).toEqual({ ok: false, problem: 'not-a-date' });
    expect(born('1', '13', '2000')).toEqual({ ok: false, problem: 'not-a-date' });
    expect(born('1.5', '1', '2000')).toEqual({ ok: false, problem: 'not-a-date' });
    expect(born('-1', '1', '2000')).toEqual({ ok: false, problem: 'not-a-date' });
    expect(born('1', '1', '20000')).toEqual({ ok: false, problem: 'not-a-date' });
  });

  test('refuses impossible dates', () => {
    expect(born('31', '12', '1899')).toEqual({ ok: false, problem: 'impossible' });
    expect(born('18', '12', '2026')).toEqual({ ok: false, problem: 'impossible' });
    expect(born('1', '1', '0')).toEqual({ ok: false, problem: 'impossible' });
  });

  test('accepts padded fields and spaces', () => {
    expect(born(' 03', '07 ', '1985')).toEqual({ ok: true, date: '1985-07-03' });
  });
});

test('today uses the phone clock, and formatDate pads', () => {
  expect(today(new Date(2026, 0, 5, 23, 59))).toEqual({ year: 2026, month: 1, day: 5 });
  expect(formatDate({ year: 987, month: 3, day: 4 })).toBe('0987-03-04');
});

describe('checkDisplayName', () => {
  test('trims and accepts names in any language', () => {
    expect(checkDisplayName('  Artem ')).toEqual({ ok: true, name: 'Artem' });
    expect(checkDisplayName('ארטיום')).toEqual({ ok: true, name: 'ארטיום' });
    expect(checkDisplayName('Ana María 🎉')).toEqual({ ok: true, name: 'Ana María 🎉' });
  });

  test('counts characters, not UTF-16 units', () => {
    expect(checkDisplayName('🎉'.repeat(40))).toEqual({ ok: true, name: '🎉'.repeat(40) });
    expect(checkDisplayName('🎉'.repeat(41))).toEqual({ ok: false, problem: 'too-long' });
    expect(checkDisplayName('x'.repeat(41))).toEqual({ ok: false, problem: 'too-long' });
  });

  test('refuses empty names and hidden characters', () => {
    expect(checkDisplayName('   ')).toEqual({ ok: false, problem: 'missing' });
    for (const hidden of ['\t', '\u202e', '\u200b', '\u2066', '\u00ad', '\ufeff', '\u0007']) {
      expect(checkDisplayName(`a${hidden}b`)).toEqual({ ok: false, problem: 'hidden-characters' });
    }
  });

  test('refuses a combining mark at the start, and more than 4 in a row', () => {
    const misplaced = { ok: false, problem: 'misplaced-marks' };
    expect(checkDisplayName('\u0301')).toEqual(misplaced);
    expect(checkDisplayName('\ufe0f')).toEqual(misplaced);
    expect(checkDisplayName(' \u0301a')).toEqual(misplaced);
    expect(checkDisplayName('a\u0301\u0302\u0303\u0304\u0305')).toEqual(misplaced);
    for (const name of [
      'a\u0301\u0302\u0303\u0304',
      '\u05e9\u05c1\u05b8\u05dc\u05d5\u05b9\u05dd',
      'Bo \u2764\ufe0f',
      'Bo 1\ufe0f\u20e3',
    ]) {
      expect(checkDisplayName(name)).toEqual({ ok: true, name });
    }
  });
});

describe('checkPassword', () => {
  test('6 or more, with a letter and a digit', () => {
    expect(checkPassword('abcd12')).toEqual({ ok: true });
    expect(checkPassword('abc12')).toEqual({ ok: false, problem: 'too-short' });
    expect(checkPassword('abcdef')).toEqual({ ok: false, problem: 'needs-letter-and-digit' });
    expect(checkPassword('123456')).toEqual({ ok: false, problem: 'needs-letter-and-digit' });
    expect(checkPassword('אבגדה12')).toEqual({ ok: false, problem: 'needs-letter-and-digit' });
  });

  test('at most 72 bytes', () => {
    expect(checkPassword('a1' + 'x'.repeat(70))).toEqual({ ok: true });
    expect(checkPassword('a1' + 'x'.repeat(71))).toEqual({ ok: false, problem: 'too-long' });
    expect(checkPassword('a1' + 'é'.repeat(36))).toEqual({ ok: false, problem: 'too-long' });
  });
});

test('checkEmail trims and checks the shape', () => {
  expect(checkEmail(' a@b.co ')).toEqual({ ok: true, email: 'a@b.co' });
  expect(checkEmail('a@b')).toEqual({ ok: false });
  expect(checkEmail('a b@c.de')).toEqual({ ok: false });
  expect(checkEmail(`${'a'.repeat(250)}@b.co`)).toEqual({ ok: false });
});

test('checkCode takes 6 digits, spaces removed', () => {
  expect(checkCode(' 123 456 ')).toEqual({ ok: true, code: '123456' });
  expect(checkCode('12345')).toEqual({ ok: false });
  expect(checkCode('1234567')).toEqual({ ok: false });
  expect(checkCode('12345a')).toEqual({ ok: false });
});

const authConfig = readFileSync(join(__dirname, '../../../supabase/config.jsonc'), 'utf8');
// The email settings alone (from "email" after "auth" up to "sms"), so the phone codes' own
// otp_length further down can never stand in for the email's.
const authStart = authConfig.indexOf('"auth": {');
const emailStart = authConfig.indexOf('"email": {', authStart);
const emailConfig = authConfig.slice(emailStart, authConfig.indexOf('"sms": {', emailStart));
const emailSetting = (key: string) =>
  Number(emailConfig.match(new RegExp(`"${key}":\\s*(\\d+)`))?.[1]);

test('the code length is the one Supabase Auth sends', () => {
  expect(authStart).toBeGreaterThan(-1);
  expect(emailStart).toBeGreaterThan(authStart);
  expect(emailSetting('otp_length')).toBe(CODE_LENGTH);
});

test('the shortest password is the one Supabase Auth accepts', () => {
  expect(Number(authConfig.match(/"minimum_password_length":\s*(\d+)/)![1])).toBe(PASSWORD_MIN);
});

test('every email with a code says how long it works, as long as Supabase Auth keeps it', () => {
  const minutes = emailSetting('otp_expiry') / 60;
  const dir = join(__dirname, '../../../supabase/templates');
  const said = readdirSync(dir)
    .map((file) => readFileSync(join(dir, file), 'utf8'))
    .filter((html) => /\{\{-?\s*\.Token\s*-?\}\}/.test(html))
    .map((html) => html.match(/It works for (\d+) minutes?\./)?.[1]);
  expect(said.length).toBeGreaterThan(0);
  expect(said).toEqual(said.map(() => String(minutes)));
});

// The database's display name checks, read from the migration, so the two can't drift apart.
const migration = readFileSync(
  join(__dirname, '../../../supabase/migrations/20261217184648_accounts.sql'),
  'utf8',
);
// Postgres writes a character beyond U+FFFF as \U0001F600; JavaScript (with the u flag) as \u{1F600}.
const fromPostgres = (pattern: string) =>
  new RegExp(
    pattern.replace(/\\U([0-9a-f]{8})/gi, (_, hex: string) => `\\u{${hex}}`),
    'u',
  );
const databaseHidden = fromPostgres(migration.match(/display_name !~ '(\[[^']+\])'/)![1]);
const [, marksAtStart, marksInARow] = migration.match(
  /accounts_display_name_marks check \(\s*display_name !~ '\^(\[[^']+\])\|(\[[^']+\])\{5\}'/,
)!;
const databaseEdgeSpace = fromPostgres(migration.match(/display_name !~ '\^(\[[^']+\])\|/)![1]);

// Every Unicode character (not the halves of surrogate pairs, which aren't characters on their own).
let all: string[] | undefined;
function everyCharacter(): string[] {
  if (!all) {
    all = [];
    for (let c = 1; c <= 0x10ffff; c++) {
      if (c < 0xd800 || c > 0xdfff) all.push(String.fromCodePoint(c));
    }
  }
  return all;
}
const hex = (ch: string) => ch.codePointAt(0)!.toString(16);

test('the app refuses the same hidden characters as the database', () => {
  const differ = everyCharacter().filter((ch) => {
    const app = checkDisplayName(`a${ch}b`);
    const appRefuses = !app.ok && app.problem === 'hidden-characters';
    return appRefuses !== databaseHidden.test(ch);
  });
  expect(differ.map(hex)).toEqual([]);
});

test('the database refuses at the start or end every space the app trims, and no other', () => {
  const differ = everyCharacter().filter((ch) => {
    const appTrims = ch.trim() === '';
    // A character the database refuses at the edge, but the app doesn't trim, must be one the app
    // refuses anyway, or the app would send a name the database turns down.
    const appRefuses = !appTrims && !checkDisplayName(`${ch}a`).ok;
    return databaseEdgeSpace.test(ch) ? !appTrims && !appRefuses : appTrims;
  });
  expect(differ.map(hex)).toEqual([]);
});

test('the app refuses every default-ignorable character but the two variation selectors emoji use', () => {
  const allowed = new Set(['fe0e', 'fe0f']);
  const missed = everyCharacter().filter((ch) => {
    if (!/\p{Default_Ignorable_Code_Point}/u.test(ch) || allowed.has(hex(ch))) return false;
    const app = checkDisplayName(`a${ch}b`);
    return app.ok || app.problem !== 'hidden-characters';
  });
  expect(missed.map(hex)).toEqual([]);
});

// Format characters are invisible by design (direction marks, joiners, tags). When Babel's Unicode
// data adds one, this fails until the app and the database refuse it.
test('the app refuses every format character', () => {
  const missed = everyCharacter().filter((ch) => {
    if (!/\p{Cf}/u.test(ch)) return false;
    const app = checkDisplayName(`a${ch}b`);
    return app.ok || app.problem !== 'hidden-characters';
  });
  expect(missed.map(hex)).toEqual([]);
});

test("the app refuses Unicode's 66 non-characters", () => {
  const nonCharacters = everyCharacter().filter((ch) => /\p{Noncharacter_Code_Point}/u.test(ch));
  expect(nonCharacters).toHaveLength(66);
  const missed = nonCharacters.filter((ch) => {
    const app = checkDisplayName(`a${ch}b`);
    return app.ok || app.problem !== 'hidden-characters';
  });
  expect(missed.map(hex)).toEqual([]);
});

test("the database's combining marks are Unicode's, the same as the app's \\p{M}", () => {
  // The same list twice: at the start, and 5 in a row.
  expect(marksInARow).toBe(marksAtStart);
  const database = fromPostgres(marksAtStart);
  const differ = everyCharacter().filter((ch) => {
    const isMark = /\p{M}/u.test(ch);
    // A character this Node's Unicode hasn't assigned yet may be a mark in the database's newer list.
    return database.test(ch) ? !isMark && !/\p{Cn}/u.test(ch) : isMark;
  });
  expect(differ.map(hex)).toEqual([]);
});
