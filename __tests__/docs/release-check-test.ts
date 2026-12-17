// scripts/release-check.mjs must block a release for every reason it lists. Each test builds a small
// project that is ready for release, breaks one thing, and checks the script notices.
import { spawnSync } from 'child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

const script = join(__dirname, '..', '..', 'scripts', 'release-check.mjs');
const PERMISSIONS = ['android.permission.INTERNET'];
const BLOCKED = ['android.permission.USE_BIOMETRIC'];

function readyInventory() {
  return {
    status: { lawyerReviewed: true, published: false },
    app: { name: 'Metz', minimumAge: 13, countries: ['IL'], androidPackage: 'com.example.metz' },
    android: { permissions: PERMISSIONS, blockedPermissions: BLOCKED, allowBackup: false },
    processors: [{ id: 'supabase', name: 'Supabase', status: 'live' }],
    categories: [{ id: 'account.email', name: 'Email address', status: 'live' }],
    protections: [{ id: 'report-button', promise: 'A Report button', status: 'live' }],
    toConfirm: [],
  };
}

function introspected(requested = PERMISSIONS, removed = BLOCKED, allowBackup = 'false') {
  const uses = [
    ...requested.map((name) => ({ $: { 'android:name': name } })),
    ...removed.map((name) => ({ $: { 'android:name': name, 'tools:node': 'remove' } })),
  ];
  const manifest = {
    'uses-permission': uses,
    application: [{ $: { 'android:allowBackup': allowBackup } }],
  };
  return { _internal: { modResults: { android: { manifest: { manifest } } } } };
}

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'release-check-'));
  mkdirSync(join(dir, 'docs', 'legal'), { recursive: true });
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function run({
  inventory = readyInventory() as Record<string, unknown>,
  pkg = 'com.example.metz' as string | null,
  policy = '# Privacy policy\n\nReady.\n',
  manifest = introspected(),
  args = [] as string[],
} = {}) {
  writeFileSync(join(dir, 'docs', 'legal', 'data-inventory.json'), JSON.stringify(inventory));
  writeFileSync(join(dir, 'docs', 'legal', 'privacy-policy.md'), policy);
  writeFileSync(
    join(dir, 'app.json'),
    JSON.stringify({ expo: { android: pkg ? { package: pkg } : {} } }),
  );
  writeFileSync(join(dir, 'introspect.json'), JSON.stringify(manifest));
  const result = spawnSync(
    process.execPath,
    [script, '--root', dir, '--introspected', join(dir, 'introspect.json'), ...args],
    { encoding: 'utf8' },
  );
  return { status: result.status, out: result.stdout + result.stderr };
}

test('passes a project that is ready for release', () => {
  const { status, out } = run();
  expect(out).toContain('nothing blocks a release');
  expect(status).toBe(0);
});

test.each([
  [
    'a placeholder is left',
    { policy: 'Stored in [[SUPABASE_REGION]].' },
    'fill in [[SUPABASE_REGION]]',
  ],
  [
    'a page is still a draft',
    { policy: '> **Draft, not in force.** Not reviewed.' },
    'still marked as a draft',
  ],
  [
    'no lawyer has reviewed',
    { inventory: { ...readyInventory(), status: { lawyerReviewed: false } } },
    'A lawyer has not reviewed',
  ],
  [
    'no countries are chosen',
    { inventory: { ...readyInventory(), app: { ...readyInventory().app, countries: [] } } },
    'countries',
  ],
  ['the package name is missing', { pkg: null }, 'Android package name is not set'],
  ['the package names differ', { pkg: 'com.example.other' }, 'Android package differs'],
  [
    'a category is only planned',
    {
      inventory: {
        ...readyInventory(),
        categories: [{ id: 'x', name: 'Display name', status: 'planned' }],
      },
    },
    "Not built yet (status 'planned'): Display name",
  ],
  [
    'a processor is only planned',
    {
      inventory: {
        ...readyInventory(),
        processors: [{ id: 'supabase', name: 'Supabase', status: 'planned' }],
      },
    },
    "Not built yet (status 'planned'): Supabase",
  ],
  [
    'a promised protection is only planned',
    {
      inventory: {
        ...readyInventory(),
        protections: [{ id: 'x', promise: 'Reports about children first', status: 'planned' }],
      },
    },
    "Promised but not built yet (status 'planned'): Reports about children first",
  ],
  [
    'a question is open',
    { inventory: { ...readyInventory(), toConfirm: ['Ask the lawyer'] } },
    'Open question: Ask the lawyer',
  ],
  [
    'Expo asks for a permission the inventory does not list',
    { manifest: introspected([...PERMISSIONS, 'android.permission.ACCESS_FINE_LOCATION']) },
    'Android permissions differ',
  ],
  [
    'Expo no longer blocks a permission',
    { manifest: introspected(PERMISSIONS, []) },
    'Blocked Android permissions differ',
  ],
  [
    'backups are turned on',
    { manifest: introspected(PERMISSIONS, BLOCKED, 'true') },
    'android:allowBackup is true',
  ],
])('blocks a release when %s', (_why, change, expected) => {
  const { status, out } = run(change as Parameters<typeof run>[0]);
  expect(out).toContain(expected);
  expect(status).toBe(1);
});

describe('--permissions-only', () => {
  const notReady = { ...readyInventory(), status: { lawyerReviewed: false }, toConfirm: ['x'] };

  test('passes when the permissions match, whatever else still blocks a release', () => {
    const { status, out } = run({ inventory: notReady, args: ['--permissions-only'] });
    expect(out).toContain('the Android permissions match the inventory');
    expect(status).toBe(0);
  });

  test.each([
    [
      'a new permission',
      introspected([...PERMISSIONS, 'android.permission.CAMERA']),
      'Android permissions differ',
    ],
    ['a block removed', introspected(PERMISSIONS, []), 'Blocked Android permissions differ'],
    ['backups on', introspected(PERMISSIONS, BLOCKED, 'true'), 'android:allowBackup is true'],
  ])('fails on %s', (_why, manifest, expected) => {
    const { status, out } = run({ inventory: notReady, manifest, args: ['--permissions-only'] });
    expect(out).toContain(expected);
    expect(status).toBe(1);
  });

  test('refuses to run without Expo', () => {
    const result = spawnSync(
      process.execPath,
      [script, '--root', dir, '--permissions-only', '--skip-expo'],
      { encoding: 'utf8' },
    );
    expect(result.status).toBe(2);
  });
});
