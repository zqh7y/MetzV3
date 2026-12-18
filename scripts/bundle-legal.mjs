// Copies the public legal pages from docs/legal into the app (src/features/legal/documents.json), so
// the app can show them before they are on the web, and offline. Run it after changing one of them:
//   node scripts/bundle-legal.mjs
// With --check it changes nothing and fails if the copy is out of date
// (__tests__/features/legal/documents-test.ts runs that on every push).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/** The pages the app shows, by the id its links use. */
const PUBLIC_PAGES = {
  terms: 'terms-of-service.md',
  privacy: 'privacy-policy.md',
  guidelines: 'community-guidelines.md',
  'child-safety': 'child-safety-standards.md',
  'delete-account': 'account-deletion.md',
};

const documents = {};
for (const [id, file] of Object.entries(PUBLIC_PAGES)) {
  const markdown = readFileSync(join(root, 'docs', 'legal', file), 'utf8');
  const title = /^# (.+)$/m.exec(markdown)?.[1];
  if (!title) throw new Error(`docs/legal/${file} has no title`);
  documents[id] = { file, title, markdown };
}

const output = join(root, 'src', 'features', 'legal', 'documents.json');
const text = `${JSON.stringify(documents, null, 2)}\n`;

if (process.argv.includes('--check')) {
  let current = '';
  try {
    current = readFileSync(output, 'utf8');
  } catch {
    // Missing counts as out of date.
  }
  if (current !== text) {
    console.error(
      'src/features/legal/documents.json is out of date: run node scripts/bundle-legal.mjs',
    );
    process.exit(1);
  }
} else {
  writeFileSync(output, text);
}
