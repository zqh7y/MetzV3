// How soon a meeting starts ("Next up" on the main screen), counted in the meeting's own time zone.
import { countdown } from '@/features/meetings/when';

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
