// The terms version must be the same in the app, the database and the documents, or sign-up
// breaks (the database refuses an old version) or records the wrong one.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { TERMS_VERSION } from '../../../src/features/account/rules';

const root = join(__dirname, '../../..');

test('the database accepts the version the app shows', () => {
  const dir = join(root, 'supabase/migrations');
  // The latest migration that defines the function decides.
  const definitions = readdirSync(dir)
    .filter((name) => name.endsWith('.sql'))
    .sort()
    .map((name) => readFileSync(join(dir, name), 'utf8'))
    .flatMap((sql) => [
      ...sql.matchAll(
        /function private\.current_terms_version\(\)[\s\S]*?select '(\d{4}-\d{2}-\d{2})'/g,
      ),
    ])
    .map((match) => match[1]);
  expect(definitions.length).toBeGreaterThan(0);
  expect(definitions.at(-1)).toBe(TERMS_VERSION);
});

test('the version is the date of the latest terms or guidelines change', () => {
  const lastUpdated = ['terms-of-service.md', 'community-guidelines.md'].map((file) => {
    const text = readFileSync(join(root, 'docs/legal', file), 'utf8');
    const match = text.match(/\*\*Last updated:\*\* (\d{4}-\d{2}-\d{2})/);
    if (!match) throw new Error(`no "Last updated" date in ${file}`);
    return match[1];
  });
  expect(TERMS_VERSION).toBe(lastUpdated.sort().at(-1));
});
