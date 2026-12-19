// The date-of-birth question stays neutral (plan-v1.md's safety review: "a neutral date-of-birth
// question"): the screens that ask for it never show the minimum age, so nobody learns which year to
// type before trying. Only "Not yet" (NotYet.tsx), shown after a refusal, says it.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const asking = ['src/app/(auth)/sign-up/about.tsx', 'src/app/finish-sign-up.tsx'];

/** The file without its comments, which may name the age for the people reading the code. */
function withoutComments(file: string): string {
  return readFileSync(join(__dirname, '../../..', file), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

test.each(asking)('%s never shows the minimum age', (file) => {
  const source = withoutComments(file);
  expect(source).toContain('DateField');
  expect(source).not.toMatch(/\b16\b|MINIMUM_AGE|or older|and over|too young/i);
});
