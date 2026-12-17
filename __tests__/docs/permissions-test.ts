// The Android permissions Expo really generates for this app must match the data inventory, which
// the privacy policy and the Play Data safety answers are written from. This runs Expo's config
// (`expo config --type introspect`) through scripts/release-check.mjs, so a new library or plugin
// that adds a permission fails here on the next push, not after the app is on Google Play.
import { spawnSync } from 'child_process';
import { join } from 'path';

const root = join(__dirname, '..', '..');

test('the permissions Expo generates match docs/legal/data-inventory.json', () => {
  const result = spawnSync(
    process.execPath,
    [join(root, 'scripts', 'release-check.mjs'), '--permissions-only', '--root', root],
    { cwd: root, encoding: 'utf8' },
  );
  expect(result.stdout + result.stderr).toContain('the Android permissions match the inventory');
  expect(result.status).toBe(0);
}, 60_000);
