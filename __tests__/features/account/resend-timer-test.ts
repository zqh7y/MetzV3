import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { RESEND_GAP_SECONDS, secondsLeft } from '@/features/account/use-resend-timer';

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
