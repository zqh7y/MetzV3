import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { INTERESTS, isInterest, tidyInterests } from '@/features/account/interests';

const migration = readFileSync(
  join(__dirname, '../../../supabase/migrations/20261218235000_account_interests.sql'),
  'utf8',
);

test('the app and the database know the same interests', () => {
  const check = migration.slice(migration.indexOf('accounts_interests_known'));
  const list = check.slice(check.indexOf('array['), check.indexOf(']::text[]'));
  const inDatabase = [...list.matchAll(/'([^']*)'/g)].map((m) => m[1]);
  expect(inDatabase).toEqual(INTERESTS.map((interest) => interest.id));
  expect(check).toContain(`cardinality(interests) <= ${INTERESTS.length}`);
});

test('each interest has a label, an emoji, and an id the database can keep', () => {
  expect(new Set(INTERESTS.map((interest) => interest.id)).size).toBe(INTERESTS.length);
  for (const interest of INTERESTS) {
    expect(interest.id).toMatch(/^[a-z]+(-[a-z]+)*$/);
    expect(interest.label.length).toBeGreaterThan(0);
    expect(interest.emoji.length).toBeGreaterThan(0);
  }
});

test('isInterest knows only the list', () => {
  expect(isInterest('food')).toBe(true);
  expect(isInterest('board-games')).toBe(true);
  expect(isInterest('Food')).toBe(false);
  expect(isInterest('')).toBe(false);
  expect(isInterest(null)).toBe(false);
  expect(isInterest(3)).toBe(false);
});

test('tidyInterests: known ones, once each, in the list order; null stays null', () => {
  expect(tidyInterests(['sport', 'food', 'sport', 'unknown', 7])).toEqual(['food', 'sport']);
  expect(tidyInterests([])).toEqual([]);
  expect(tidyInterests(null)).toBeNull();
  expect(tidyInterests(undefined)).toBeNull();
});
