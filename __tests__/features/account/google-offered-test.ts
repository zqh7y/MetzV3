import { offersGoogle } from '../../../src/features/account/use-google-sign-in';

const until = { year: 2031, month: 3, day: 1 };

test('Google is offered only with Google, and once the phone is known to remember no refusal', () => {
  expect(offersGoogle(true, { checked: true, until: null })).toBe(true);
  // Not yet known: nothing that could send the email first.
  expect(offersGoogle(true, { checked: false, until: null })).toBe(false);
  // An under-16 was refused on this phone: no Google, on any signed-out screen.
  expect(offersGoogle(true, { checked: true, until })).toBe(false);
  expect(offersGoogle(false, { checked: true, until: null })).toBe(false);
});
