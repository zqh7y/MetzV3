// docs/project/tech-stack.md explains every package the project uses. This keeps it from falling
// behind: adding or removing a package without updating the file fails the tests.
import { readFileSync } from 'fs';
import { join } from 'path';

const root = join(__dirname, '..', '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const doc = readFileSync(join(root, 'docs', 'project', 'tech-stack.md'), 'utf8');

// The package names in the first column of the tables under "## Every package".
function documentedPackages(markdown: string): Set<string> {
  const start = markdown.indexOf('\n## Every package');
  if (start < 0) throw new Error('tech-stack.md has no "## Every package" section');
  const next = markdown.indexOf('\n## ', start + 1);
  const section = markdown.slice(start, next < 0 ? undefined : next);
  const names = new Set<string>();
  for (const line of section.split('\n')) {
    if (!line.startsWith('|')) continue;
    const firstCell = line.split('|')[1] ?? '';
    for (const match of firstCell.matchAll(/`([^`]+)`/g)) names.add(match[1]);
  }
  return names;
}

const used = new Set<string>([
  ...Object.keys(pkg.dependencies ?? {}),
  ...Object.keys(pkg.devDependencies ?? {}),
]);
const documented = documentedPackages(doc);

test('finds the package list in tech-stack.md', () => {
  expect(documented.size).toBeGreaterThan(10);
});

test('every package in package.json is explained in docs/project/tech-stack.md', () => {
  const missing = [...used].filter((name) => !documented.has(name)).sort();
  expect(missing).toEqual([]);
});

test('docs/project/tech-stack.md lists no package that package.json no longer has', () => {
  const stale = [...documented].filter((name) => !used.has(name)).sort();
  expect(stale).toEqual([]);
});
