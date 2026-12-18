// The main screen's greeting follows the phone's clock, and its date reads day before month.
import { dayLine, helloFor } from '@/ui/greeting';

const at = (hour: number, minute = 0) => new Date(2026, 11, 18, hour, minute);

it.each([
  [0, 0, 'Good evening'],
  [4, 59, 'Good evening'],
  [5, 0, 'Good morning'],
  [11, 59, 'Good morning'],
  [12, 0, 'Good afternoon'],
  [17, 59, 'Good afternoon'],
  [18, 0, 'Good evening'],
  [23, 59, 'Good evening'],
])('at %i:%i it says %s', (hour, minute, hello) => {
  expect(helloFor(at(hour, minute))).toBe(hello);
});

it('writes the date as the weekday, then the day and the month', () => {
  expect(dayLine(at(19))).toBe('Friday · 18 December');
  expect(dayLine(new Date(2027, 0, 7, 9))).toBe('Thursday · 7 January');
});
