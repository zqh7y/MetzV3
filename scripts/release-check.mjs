#!/usr/bin/env node
// Lists what still stands between Metz and a public release, and exits 1 while anything does.
// Run it before every release: `npm run release:check`. It is not part of CI, because it is
// expected to fail until launch.
// Usage: node scripts/release-check.mjs [--skip-expo | --introspected <file.json>] [--permissions-only] [--root <dir>]
// (--introspected reads the output of `npx expo config --type introspect --json` from a file: for tests.)
// --permissions-only checks just the Android permissions against the inventory. It should always
// pass, so a test runs it on every push (`__tests__/docs/permissions-test.ts`).
//
// Checks: no [[placeholder]] left in the legal documents or the data inventory; no draft banner on
// a published page; a lawyer has reviewed them; the countries, the Android package and every open
// question are decided; nothing in the inventory is still 'planned'; and (unless --skip-expo) the
// Android permissions Expo will generate match the inventory.

import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLISHED = [
  'privacy-policy.md',
  'terms-of-service.md',
  'community-guidelines.md',
  'child-safety-standards.md',
  'account-deletion.md',
];

function sameSet(a, b) {
  const x = [...new Set(a)].sort();
  const y = [...new Set(b)].sort();
  return x.length === y.length && x.every((v, i) => v === y[i]);
}

/** The Android permissions requested and removed in the manifest Expo will generate. */
export function manifestPermissions(introspected) {
  const manifest = introspected?._internal?.modResults?.android?.manifest?.manifest;
  const entries = manifest?.['uses-permission'] ?? [];
  const requested = [];
  const removed = [];
  for (const entry of entries) {
    const name = entry?.$?.['android:name'];
    if (!name) continue;
    (entry.$['tools:node'] === 'remove' ? removed : requested).push(name);
  }
  const allowBackup = manifest?.application?.[0]?.$?.['android:allowBackup'];
  return { requested, removed, allowBackup };
}

/** Where the Android permissions Expo will generate differ from the inventory. */
export function permissionProblems(inventory, introspected) {
  const problems = [];
  const { requested, removed, allowBackup } = manifestPermissions(introspected);
  if (!sameSet(requested, inventory.android?.permissions ?? [])) {
    problems.push(
      `Android permissions differ from the inventory: Expo generates ${JSON.stringify(requested.sort())}`,
    );
  }
  if (!sameSet(removed, inventory.android?.blockedPermissions ?? [])) {
    problems.push(
      `Blocked Android permissions differ from the inventory: Expo removes ${JSON.stringify(removed.sort())}`,
    );
  }
  if (String(allowBackup) !== String(inventory.android?.allowBackup)) {
    problems.push(
      `android:allowBackup is ${allowBackup}, the inventory says ${inventory.android?.allowBackup}`,
    );
  }
  return problems;
}

/** Every problem that blocks a release, as plain sentences. */
export function findProblems(root, { introspected } = {}) {
  const problems = [];
  const legal = join(root, 'docs', 'legal');
  const inventory = JSON.parse(readFileSync(join(legal, 'data-inventory.json'), 'utf8'));
  const appJson = JSON.parse(readFileSync(join(root, 'app.json'), 'utf8'));

  const files = [
    'data-inventory.json',
    ...readdirSync(legal)
      .filter((f) => f.endsWith('.md'))
      .sort(),
  ];
  for (const file of files) {
    const text = readFileSync(join(legal, file), 'utf8');
    const placeholders = [...new Set(text.match(/\[\[[A-Z0-9_]+\]\]/g) ?? [])];
    if (placeholders.length)
      problems.push(`docs/legal/${file}: fill in ${placeholders.join(', ')}`);
    if (PUBLISHED.includes(file) && /\*\*Draft, not in force\.\*\*/.test(text)) {
      problems.push(`docs/legal/${file}: still marked as a draft`);
    }
  }

  if (inventory.status?.lawyerReviewed !== true) {
    problems.push(
      'A lawyer has not reviewed the legal documents (data-inventory.json: status.lawyerReviewed)',
    );
  }
  if (!Array.isArray(inventory.app?.countries) || inventory.app.countries.length === 0) {
    problems.push(
      'The countries Metz is offered in are not decided (data-inventory.json: app.countries)',
    );
  }
  const pkg = appJson.expo?.android?.package;
  if (!inventory.app?.androidPackage || !pkg) {
    problems.push(
      'The Android package name is not set (app.json: expo.android.package, and data-inventory.json: app.androidPackage)',
    );
  } else if (inventory.app.androidPackage !== pkg) {
    problems.push(
      `The Android package differs: app.json has ${pkg}, data-inventory.json has ${inventory.app.androidPackage}`,
    );
  }
  for (const item of [...(inventory.processors ?? []), ...(inventory.categories ?? [])]) {
    if (item.status !== 'live')
      problems.push(`Not built yet (status '${item.status}'): ${item.name}`);
  }
  for (const protection of inventory.protections ?? []) {
    if (protection.status !== 'live')
      problems.push(
        `Promised but not built yet (status '${protection.status}'): ${protection.promise}`,
      );
  }
  for (const question of inventory.toConfirm ?? []) problems.push(`Open question: ${question}`);

  if (introspected) problems.push(...permissionProblems(inventory, introspected));
  return problems;
}

function introspect(root) {
  // The config needs the app's public Supabase values to load. Permissions don't depend on them, so
  // the same placeholders as CI are used when they aren't set.
  const env = {
    EXPO_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_ci_placeholder',
    ...process.env,
  };
  // The project's own Expo CLI, run with this Node: no npx, so nothing is looked up or downloaded.
  const cli = createRequire(join(root, 'package.json')).resolve('expo/bin/cli');
  const out = execFileSync(process.execPath, [cli, 'config', '--type', 'introspect', '--json'], {
    cwd: root,
    env,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  return JSON.parse(out);
}

function main(argv) {
  const rootIndex = argv.indexOf('--root');
  const root = resolve(rootIndex >= 0 ? argv[rootIndex + 1] : process.cwd());
  const fileIndex = argv.indexOf('--introspected');
  const permissionsOnly = argv.includes('--permissions-only');
  if (permissionsOnly && argv.includes('--skip-expo')) {
    console.error(
      'release-check: --permissions-only needs Expo; it cannot be used with --skip-expo.',
    );
    return 2;
  }
  let introspected;
  if (fileIndex >= 0) introspected = JSON.parse(readFileSync(argv[fileIndex + 1], 'utf8'));
  else if (!argv.includes('--skip-expo')) introspected = introspect(root);

  if (permissionsOnly) {
    const inventory = JSON.parse(
      readFileSync(join(root, 'docs', 'legal', 'data-inventory.json'), 'utf8'),
    );
    const problems = permissionProblems(inventory, introspected);
    if (problems.length === 0) {
      console.log('release-check: the Android permissions match the inventory.');
      return 0;
    }
    for (const problem of problems) console.log(`- ${problem}`);
    return 1;
  }

  const problems = findProblems(root, { introspected });
  if (problems.length === 0) {
    console.log('release-check: nothing blocks a release.');
    return 0;
  }
  console.log(`release-check: ${problems.length} things block a release:`);
  for (const problem of problems) console.log(`- ${problem}`);
  return 1;
}

function isMain() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

if (isMain()) process.exitCode = main(process.argv.slice(2));
