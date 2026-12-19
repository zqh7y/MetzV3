// How soon a meeting starts ("Next up" on the main screen), counted in the meeting's own time zone.
import {
  countdown,
  dayOf,
  isLive,
  LIVE_FOR,
  nextDate,
  nextLiveChange,
  pickNextUp,
  quickDays,
  soonestLiveChange,
  whenParts,
} from '@/features/meetings/when';

const TZ = 'Asia/Jerusalem'; // UTC+2 in winter
// Thursday 7 January 2027, 18:00 in Jerusalem.
const now = Date.parse('2027-01-07T16:00:00Z');
const at = (iso: string) => countdown(iso, TZ, now);

describe('countdown', () => {
  it('says "started" once the meeting has begun', () => {
    expect(at('2027-01-07T16:00:00Z')).toBe('started');
    expect(at('2027-01-07T15:00:00Z')).toBe('started');
  });

  it('counts minutes in the last hour, rounding up', () => {
    expect(at('2027-01-07T16:00:30Z')).toBe('in 1 min');
    expect(at('2027-01-07T16:25:00Z')).toBe('in 25 min');
    expect(at('2027-01-07T16:59:00Z')).toBe('in 59 min');
  });

  it('counts hours later the same day', () => {
    expect(at('2027-01-07T17:00:00Z')).toBe('in 1 hour');
    expect(at('2027-01-07T19:30:00Z')).toBe('in 3 hours');
  });

  it('counts hours, not "tomorrow", when it is under six hours away past midnight', () => {
    // 01:00 Friday in Jerusalem, 7 hours away: tomorrow. 23:30 Thursday to 00:30 Friday: hours.
    expect(at('2027-01-07T23:00:00Z')).toBe('tomorrow');
    expect(countdown('2027-01-07T22:30:00Z', TZ, Date.parse('2027-01-07T21:30:00Z'))).toBe(
      'in 1 hour',
    );
  });

  it('says "tomorrow" by the calendar of the meeting’s time zone', () => {
    // 10:00 Friday in Jerusalem.
    expect(at('2027-01-08T08:00:00Z')).toBe('tomorrow');
    // 00:30 Friday in Jerusalem is still Thursday in UTC: the place's calendar decides.
    expect(at('2027-01-07T22:30:00Z')).toBe('tomorrow');
  });

  it('counts days, then weeks, then months', () => {
    expect(at('2027-01-09T16:00:00Z')).toBe('in 2 days');
    expect(at('2027-01-13T16:00:00Z')).toBe('in 6 days');
    expect(at('2027-01-14T16:00:00Z')).toBe('in 1 week');
    expect(at('2027-01-28T16:00:00Z')).toBe('in 3 weeks');
    expect(at('2027-02-06T16:00:00Z')).toBe('in 1 month');
    expect(at('2027-04-07T16:00:00Z')).toBe('in 3 months');
  });

  it('counts calendar days across a clock change', () => {
    // Israel moves to summer time on Friday 26 March 2027: Thursday 25th 18:00 to Saturday 27th 18:00.
    expect(countdown('2027-03-27T15:00:00Z', TZ, Date.parse('2027-03-25T16:00:00Z'))).toBe(
      'in 2 days',
    );
  });
});

// The day under a meeting's date on Check your meeting, so a wrong day is easy to see.
describe('dayOf', () => {
  it('names the day of a calendar date', () => {
    expect(dayOf('2026-12-25')).toBe('Friday 25 December');
    expect(dayOf('2027-01-07')).toBe('Thursday 7 January');
    expect(dayOf('2028-02-29')).toBe('Tuesday 29 February');
    expect(dayOf('2026-12-26')).toBe('Saturday 26 December');
    expect(dayOf('2026-12-27')).toBe('Sunday 27 December');
  });

  it('says nothing for a date that is half typed or does not exist', () => {
    for (const date of ['', '2026-12-', '2026-2-5', '2026-13-01', '2026-02-30', '2027-02-29'])
      expect(dayOf(date)).toBeNull();
  });
});

describe('nextDate', () => {
  const today = '2026-12-18';
  it('is this year while the day is still to come, today included', () => {
    expect(nextDate('25', '12', today)).toBe('2026-12-25');
    expect(nextDate('18', '12', today)).toBe('2026-12-18');
    expect(nextDate('5', '12', '2026-12-01')).toBe('2026-12-05');
  });
  it('is next year once the day has gone', () => {
    expect(nextDate('17', '12', today)).toBe('2027-12-17');
    expect(nextDate('10', '1', today)).toBe('2027-01-10');
    expect(nextDate('01', '01', today)).toBe('2027-01-01');
  });
  it('finds the next 29 February', () => {
    expect(nextDate('29', '2', today)).toBe('2028-02-29');
    expect(nextDate('29', '2', '2028-02-29')).toBe('2028-02-29');
  });
  it('gives nothing for a day that never comes, or a half-typed one', () => {
    expect(nextDate('31', '2', today)).toBe('');
    expect(nextDate('31', '4', today)).toBe('');
    expect(nextDate('0', '5', today)).toBe('');
    expect(nextDate('12', '13', today)).toBe('');
    expect(nextDate('', '5', today)).toBe('');
    expect(nextDate('5', '', today)).toBe('');
  });
});

describe('quickDays', () => {
  const dates = (today: string) => quickDays(today).map((q) => `${q.label} ${q.date}`);
  it('gives today, tomorrow and the coming Friday and Saturday', () => {
    // Monday 21 December 2026.
    expect(dates('2026-12-21')).toEqual([
      'Today 2026-12-21',
      'Tomorrow 2026-12-22',
      'Friday 2026-12-25',
      'Saturday 2026-12-26',
    ]);
  });
  it('gives only the Saturday when tomorrow is the Friday', () => {
    expect(dates('2026-12-24')).toEqual([
      'Today 2026-12-24',
      'Tomorrow 2026-12-25',
      'Saturday 2026-12-26',
    ]);
  });
  it('gives the next weekend on a Friday and a Saturday, across the year', () => {
    expect(dates('2026-12-25')).toEqual([
      'Today 2026-12-25',
      'Tomorrow 2026-12-26',
      'Friday 2027-01-01',
      'Saturday 2027-01-02',
    ]);
    expect(dates('2026-12-26')).toEqual([
      'Today 2026-12-26',
      'Tomorrow 2026-12-27',
      'Friday 2027-01-01',
      'Saturday 2027-01-02',
    ]);
  });
});

describe('isLive and nextLiveChange', () => {
  const start = '2027-01-07T17:30:00Z';
  const t = (iso: string) => Date.parse(iso);

  it('is live from the start for three hours, and not before or after', () => {
    expect(LIVE_FOR).toBe(3 * 60 * 60 * 1000);
    expect(isLive(start, t('2027-01-07T17:29:59Z'))).toBe(false);
    expect(isLive(start, t('2027-01-07T17:30:00Z'))).toBe(true);
    expect(isLive(start, t('2027-01-07T20:29:59Z'))).toBe(true);
    expect(isLive(start, t('2027-01-07T20:30:00Z'))).toBe(false);
    expect(isLive(start, t('2027-01-08T17:00:00Z'))).toBe(false);
  });

  it('says when the live state next changes, and null once it never will', () => {
    expect(nextLiveChange(start, t('2027-01-07T10:00:00Z'))).toBe(t('2027-01-07T17:30:00Z'));
    expect(nextLiveChange(start, t('2027-01-07T17:30:00Z'))).toBe(t('2027-01-07T20:30:00Z'));
    expect(nextLiveChange(start, t('2027-01-07T20:30:00Z'))).toBeNull();
  });
});

describe('soonestLiveChange and pickNextUp', () => {
  const t = (iso: string) => Date.parse(iso);
  const first = { id: 'a', starts_at: '2027-01-07T11:00:00Z' };
  const second = { id: 'b', starts_at: '2027-01-07T15:00:00Z' };

  it('wakes at the soonest start or three-hour mark of any meeting, and null once none is left', () => {
    const starts = [first.starts_at, second.starts_at];
    expect(soonestLiveChange(starts, t('2027-01-07T10:00:00Z'))).toBe(t('2027-01-07T11:00:00Z'));
    expect(soonestLiveChange(starts, t('2027-01-07T12:00:00Z'))).toBe(t('2027-01-07T14:00:00Z'));
    expect(soonestLiveChange(starts, t('2027-01-07T14:00:00Z'))).toBe(t('2027-01-07T15:00:00Z'));
    expect(soonestLiveChange(starts, t('2027-01-07T16:00:00Z'))).toBe(t('2027-01-07T18:00:00Z'));
    expect(soonestLiveChange(starts, t('2027-01-07T18:00:00Z'))).toBeNull();
    expect(soonestLiveChange([], t('2027-01-07T10:00:00Z'))).toBeNull();
  });

  it('gives Next up to the first meeting happening now or still to come, else the first', () => {
    const both = [first, second];
    expect(pickNextUp(both, t('2027-01-07T10:00:00Z'))).toBe(first);
    expect(pickNextUp(both, t('2027-01-07T13:59:59Z'))).toBe(first);
    expect(pickNextUp(both, t('2027-01-07T14:00:00Z'))).toBe(second);
    expect(pickNextUp(both, t('2027-01-07T17:00:00Z'))).toBe(second);
    expect(pickNextUp(both, t('2027-01-07T19:00:00Z'))).toBe(first);
    expect(pickNextUp([], t('2027-01-07T10:00:00Z'))).toBeUndefined();
  });
});

describe('whenParts', () => {
  test("the time and the day, in the meeting's own time zone", () => {
    // 17:30 in London is 19:30 in Israel (winter, UTC+2) and 02:30 the next day in Tokyo (UTC+9).
    expect(whenParts('2026-12-24T17:30:00Z', 'Asia/Jerusalem')).toEqual({
      time: '19:30',
      day: 'Thursday 24 December',
    });
    expect(whenParts('2026-12-24T17:30:00Z', 'Asia/Tokyo')).toEqual({
      time: '02:30',
      day: 'Friday 25 December',
    });
  });
});
