import {
  birthDateRefusedUntil,
  onRefusal,
  type RefusalStore,
  refusedUntil,
  rememberRefusal,
  remembering,
  sixteenthBirthday,
} from '../../../src/features/account/age-refusal';
import { checkBirthDate } from '../../../src/features/account/rules';
import { birthDateOf, dateInWords } from '../../../src/features/account/use-refusal';

function memoryStore(initial: string | null = null) {
  let value = initial;
  const store: RefusalStore & { value: () => string | null } = {
    get: async () => value,
    set: async (next) => {
      value = next;
    },
    remove: async () => {
      value = null;
    },
    value: () => value,
  };
  return store;
}

const failing: RefusalStore = {
  get: () => Promise.reject(new Error('locked')),
  set: () => Promise.reject(new Error('locked')),
  remove: () => Promise.reject(new Error('locked')),
};

describe('sixteenthBirthday', () => {
  test('the same day 16 years later', () => {
    expect(sixteenthBirthday({ year: 2012, month: 3, day: 9 })).toEqual({
      year: 2028,
      month: 3,
      day: 9,
    });
  });

  test('29 February: 1 March when that year has no 29th, the 29th when it has', () => {
    expect(sixteenthBirthday({ year: 2012, month: 2, day: 29 })).toEqual({
      year: 2028,
      month: 2,
      day: 29,
    });
    expect(sixteenthBirthday({ year: 2016, month: 2, day: 29 })).toEqual({
      year: 2032,
      month: 2,
      day: 29,
    });
    expect(sixteenthBirthday({ year: 2008, month: 2, day: 29 })).toEqual({
      year: 2024,
      month: 2,
      day: 29,
    });
    expect(sixteenthBirthday({ year: 2004, month: 2, day: 29 })).toEqual({
      year: 2020,
      month: 2,
      day: 29,
    });
    expect(sixteenthBirthday({ year: 2011, month: 2, day: 28 })).toEqual({
      year: 2027,
      month: 2,
      day: 28,
    });
  });

  test('29 February to a year without one', () => {
    // 2000 + 16 = 2016 has one; 1996 + 16 = 2012 has one; 2084 + 16 = 2100 has none.
    expect(sixteenthBirthday({ year: 2084, month: 2, day: 29 })).toEqual({
      year: 2100,
      month: 3,
      day: 1,
    });
  });
});

describe('the date of birth sent for a remembered refusal', () => {
  const fields = ({ year, month, day }: { year: number; month: number; day: number }) => ({
    year: String(year),
    month: String(month),
    day: String(day),
  });

  test('under 16 until the remembered day, and 16 from it, as the refusal said', () => {
    for (const birth of [
      { year: 2012, month: 3, day: 9 },
      { year: 2012, month: 2, day: 29 },
      { year: 2011, month: 12, day: 31 },
    ]) {
      const until = sixteenthBirthday(birth);
      const sent = birthDateRefusedUntil(until);
      const dayBefore = new Date(Date.UTC(until.year, until.month - 1, until.day - 1));
      const before = {
        year: dayBefore.getUTCFullYear(),
        month: dayBefore.getUTCMonth() + 1,
        day: dayBefore.getUTCDate(),
      };
      expect([birth, checkBirthDate(fields(sent), before)]).toEqual([
        birth,
        { ok: false, problem: 'too-young' },
      ]);
      expect(checkBirthDate(fields(sent), until).ok).toBe(true);
    }
  });
});

describe('remembering a refusal', () => {
  const on = { year: 2026, month: 12, day: 17 };

  test('keeps only the date from which the person may try again', async () => {
    const store = memoryStore();
    await rememberRefusal({ year: 2012, month: 5, day: 1 }, store);
    expect(store.value()).toBe('2028-05-01');
    expect(await refusedUntil(on, store)).toEqual({ year: 2028, month: 5, day: 1 });
  });

  test('a date that has come is forgotten', async () => {
    const store = memoryStore('2026-12-17');
    expect(await refusedUntil(on, store)).toBeNull();
    expect(store.value()).toBeNull();
    const tomorrow = memoryStore('2026-12-18');
    expect(await refusedUntil(on, tomorrow)).toEqual({ year: 2026, month: 12, day: 18 });
  });

  test('a value it can’t read is forgotten', async () => {
    const store = memoryStore('soon');
    expect(await refusedUntil(on, store)).toBeNull();
    expect(store.value()).toBeNull();
  });

  test('storage that refuses: nothing remembered, nothing thrown', async () => {
    await expect(rememberRefusal({ year: 2012, month: 5, day: 1 }, failing)).resolves.toBe(
      undefined,
    );
    await expect(refusedUntil(on, failing)).resolves.toBeNull();
  });

  test('screens already open hear about a refusal, even when storage refuses', async () => {
    const heard = jest.fn();
    const stop = onRefusal(heard);
    await rememberRefusal({ year: 2012, month: 5, day: 1 }, failing);
    expect(heard).toHaveBeenCalledTimes(1);
    stop();
    await rememberRefusal({ year: 2012, month: 5, day: 1 }, memoryStore());
    expect(heard).toHaveBeenCalledTimes(1);
  });

  test('the phone’s store keeps the refusal in memory when its storage refuses', async () => {
    const store = remembering(failing);
    await expect(store.set('2028-05-01')).rejects.toThrow('locked');
    expect(await store.get()).toBe('2028-05-01');
    await expect(store.remove()).rejects.toThrow('locked');
    expect(await store.get()).toBeNull();
  });

  test('the phone’s store reads its storage until something is remembered', async () => {
    const storage = memoryStore('2030-01-01');
    const store = remembering(storage);
    expect(await store.get()).toBe('2030-01-01');
    await store.set('2031-02-02');
    expect(storage.value()).toBe('2031-02-02');
  });
});

describe('the date in words', () => {
  test('day, month name, year, so day and month can’t be mixed up', () => {
    expect(dateInWords({ year: 2028, month: 3, day: 1 })).toBe('1 March 2028');
    expect(dateInWords({ year: 2030, month: 12, day: 31 })).toBe('31 December 2030');
  });

  test('the date typed in the three fields', () => {
    expect(birthDateOf({ day: '07', month: '3', year: '2012' })).toEqual({
      year: 2012,
      month: 3,
      day: 7,
    });
  });
});
