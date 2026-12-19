// The profile's facts: the letter in its round mark, "Member since", and the two numbers.
import { initialOf, meetingCounts, memberSince } from '@/features/account/profile';

describe('initialOf', () => {
  test('the first letter, as a capital', () => {
    expect(initialOf('dana Levi')).toBe('D');
    expect(initialOf('  artem')).toBe('A');
  });
  test('a Hebrew name keeps its letter', () => {
    expect(initialOf('דנה')).toBe('ד');
  });
  test('a character outside the basic plane stays whole', () => {
    expect(initialOf('𝒜lex')).toBe('𝒜');
  });
  test('an empty name has no letter', () => {
    expect(initialOf('   ')).toBe('');
  });
});

describe('memberSince', () => {
  test('the month and the year', () => {
    expect(memberSince('2026-12-15T12:00:00Z')).toBe('December 2026');
    expect(memberSince('2027-01-15T12:00:00Z')).toBe('January 2027');
  });
  test('nothing for a date that cannot be read', () => {
    expect(memberSince('not a date')).toBeNull();
  });
});

describe('meetingCounts', () => {
  const now = Date.parse('2026-12-19T12:00:00Z');
  const at = (hoursFromNow: number) => ({
    starts_at: new Date(now + hoursFromNow * 3600 * 1000).toISOString(),
  });
  test('coming up until a day after the start, like All meetings', () => {
    expect(meetingCounts([at(5), at(-2), at(-23), at(-25), at(-24 * 20)], now)).toEqual({
      comingUp: 3,
      recent: 2,
    });
  });
  test('none', () => {
    expect(meetingCounts([], now)).toEqual({ comingUp: 0, recent: 0 });
  });
});
