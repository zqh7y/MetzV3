// When someone is refused for being under 16, the app remembers it on the phone, so going back and
// typing an earlier year doesn't simply work (docs/legal/risk-assessment.md). It keeps only the date
// from which the person may try again (their 16th birthday), only on this phone, never sent anywhere.
// On a phone it is kept in the Keychain or Keystore; on the web (only the meeting pages are meant
// for the web), in the browser's storage.
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { type CalendarDate, formatDate, MINIMUM_AGE, today } from './rules';

const KEY = 'metz.age-refusal.try-again-from';

export type RefusalStore = {
  get: () => Promise<string | null>;
  set: (value: string) => Promise<void>;
  remove: () => Promise<void>;
};

const phoneStore: RefusalStore = {
  get: () => SecureStore.getItemAsync(KEY),
  set: (value) => SecureStore.setItemAsync(KEY, value),
  remove: () => SecureStore.deleteItemAsync(KEY),
};

const webStore: RefusalStore = {
  get: async () => globalThis.localStorage?.getItem(KEY) ?? null,
  set: async (value) => globalThis.localStorage?.setItem(KEY, value),
  remove: async () => globalThis.localStorage?.removeItem(KEY),
};

/**
 * Also keeps the value in memory, so a refusal shows for the rest of this run even if the phone's
 * storage refuses to keep it, and a screen that reads it straight after sees it at once.
 */
export function remembering(store: RefusalStore): RefusalStore {
  let memory: string | null | undefined;
  return {
    get: async () => (memory !== undefined ? memory : store.get()),
    set: async (value) => {
      memory = value;
      await store.set(value);
    },
    remove: async () => {
      memory = null;
      await store.remove();
    },
  };
}

export const defaultRefusalStore = remembering(Platform.OS === 'web' ? webStore : phoneStore);

const listeners = new Set<() => void>();

/** Calls back when a refusal is remembered, so screens already open can show it. */
export function onRefusal(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The 16th birthday. Someone born on 29 February turns 16 on 1 March when that year has no 29th. */
export function sixteenthBirthday(birth: CalendarDate): CalendarDate {
  const year = birth.year + MINIMUM_AGE;
  const daysInMonth = new Date(Date.UTC(year, birth.month, 0)).getUTCDate();
  return birth.day <= daysInMonth
    ? { year, month: birth.month, day: birth.day }
    : { year, month: birth.month + 1, day: 1 };
}

/**
 * A date of birth that makes someone exactly as old as the remembered refusal says: under 16 until
 * `until` (their 16th birthday), for the database to refuse the same way.
 */
export function birthDateRefusedUntil(until: CalendarDate): CalendarDate {
  return { year: until.year - MINIMUM_AGE, month: until.month, day: until.day };
}

function parse(value: string | null): CalendarDate | null {
  const match = value ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

const before = (a: CalendarDate, b: CalendarDate) =>
  a.year - b.year || a.month - b.month || a.day - b.day;

/** Remembers a refusal. Best effort: if the phone's storage refuses, the refusal still stands. */
export async function rememberRefusal(
  birth: CalendarDate,
  store: RefusalStore = defaultRefusalStore,
): Promise<void> {
  try {
    await store.set(formatDate(sixteenthBirthday(birth)));
  } catch {
    // Nothing else to do: the database refuses an under-16 whatever the phone remembers.
  }
  for (const listener of listeners) listener();
}

/**
 * The date from which this phone may try signing up again, or null if nothing stops it. A date that
 * has come, or a value that can't be read, is forgotten: this only slows down a change of mind, and
 * the database checks the age whatever the phone remembers.
 */
export async function refusedUntil(
  on: CalendarDate = today(),
  store: RefusalStore = defaultRefusalStore,
): Promise<CalendarDate | null> {
  let value: string | null;
  try {
    value = await store.get();
  } catch {
    return null;
  }
  if (value === null) return null;
  const until = parse(value);
  if (!until || before(until, on) <= 0) {
    await store.remove().catch(() => undefined);
    return null;
  }
  return until;
}
