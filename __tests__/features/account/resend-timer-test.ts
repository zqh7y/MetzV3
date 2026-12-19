import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { RESEND_GAP_SECONDS, resendLabel, secondsLeft } from '@/features/account/use-resend-timer';

describe('resendLabel', () => {
  it('says the wait in minutes and seconds, with two digits for the seconds', () => {
    expect(resendLabel(60)).toBe('Send a new code in 1:00');
    expect(resendLabel(42)).toBe('Send a new code in 0:42');
    expect(resendLabel(5)).toBe('Send a new code in 0:05');
  });

  it('offers a new code once the wait is over', () => {
    expect(resendLabel(0)).toBe('Send a new code');
    expect(resendLabel(-1)).toBe('Send a new code');
  });
});

describe('secondsLeft', () => {
  const sent = 1_000_000;

  it('counts down whole seconds, rounding up', () => {
    expect(secondsLeft(sent, sent, 60)).toBe(60);
    expect(secondsLeft(sent, sent + 500, 60)).toBe(60);
    expect(secondsLeft(sent, sent + 1000, 60)).toBe(59);
    expect(secondsLeft(sent, sent + 59_001, 60)).toBe(1);
  });

  it('reaches 0 at the gap and never goes below it', () => {
    expect(secondsLeft(sent, sent + 60_000, 60)).toBe(0);
    expect(secondsLeft(sent, sent + 600_000, 60)).toBe(0);
  });
});

it('waits as long as Supabase makes an address wait between two emails', () => {
  const config = readFileSync(join(__dirname, '../../../supabase/config.jsonc'), 'utf8');
  // The first max_frequency after "auth" then "email": the email settings' own.
  const auth = config.indexOf('"auth": {');
  const email = config.indexOf('"email": {', auth);
  expect(auth).toBeGreaterThan(-1);
  expect(email).toBeGreaterThan(auth);
  const frequency = /"max_frequency":\s*"(\d+)s"/.exec(config.slice(email));
  expect(frequency?.[1]).toBe(String(RESEND_GAP_SECONDS));
});
