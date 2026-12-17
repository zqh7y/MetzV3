// docs/legal/data-inventory.json is the single source of truth for what Metz collects. These tests fail
// when the legal documents, app.json or package.json drift from it, so a change to the app's data or
// permissions can't ship without its documents changing too.
import { existsSync, readdirSync, readFileSync } from 'fs';
import { dirname, join, resolve } from 'path';

const root = join(__dirname, '..', '..');
const legal = join(root, 'docs', 'legal');
const read = (...parts: string[]) => readFileSync(join(...parts), 'utf8');

type PlayEntry = { type: string; collected: boolean; shared: boolean; purposes: string[] };
type Category = {
  id: string;
  name: string;
  status: 'planned' | 'live';
  leavesDevice: boolean;
  required: boolean;
  visibleTo: string;
  purposes: string[];
  legalBasis: string;
  retention: string;
  recipients: string[];
  playDataSafety: PlayEntry | null;
};
type Inventory = {
  status: { lawyerReviewed: boolean; published: boolean };
  publisher: { name: string; contactEmail: string; childSafetyContact: string };
  app: {
    name: string;
    minimumAge: number;
    adultAge: number;
    countries: string[];
    androidPackage: string | null;
  };
  android: { permissions: string[]; blockedPermissions: string[]; allowBackup: boolean };
  processors: { id: string; name: string; status: string }[];
  categories: Category[];
  packages: Record<string, string>;
  protections: { id: string; promise: string; where: string[]; status: string }[];
};

const inventory: Inventory = JSON.parse(read(legal, 'data-inventory.json'));
const appJson = JSON.parse(read(root, 'app.json'));
const pkg = JSON.parse(read(root, 'package.json'));
const doc = (name: string) => read(legal, name);
const processorIds = inventory.processors.map((p) => p.id);
const PUBLISHED = [
  'privacy-policy.md',
  'terms-of-service.md',
  'community-guidelines.md',
  'child-safety-standards.md',
  'account-deletion.md',
];

/** The table row whose first cell is `name`, or starts with `**name**` (a bold name and a note after it). */
function row(markdown: string, name: string): string | undefined {
  return markdown.split('\n').find((line) => {
    if (!line.startsWith('|')) return false;
    const cell = (line.split('|')[1] ?? '').trim();
    return cell === name || cell.startsWith(`**${name}**`);
  });
}

describe('the data inventory', () => {
  test('every category is complete', () => {
    expect(inventory.categories.length).toBeGreaterThan(5);
    for (const c of inventory.categories) {
      expect(
        [c.id, c.name, c.visibleTo, c.legalBasis, c.retention].every((v) => v.trim().length > 0),
      ).toBe(true);
      expect(['planned', 'live']).toContain(c.status);
      expect(c.purposes.length).toBeGreaterThan(0);
      if (c.playDataSafety) {
        expect(c.playDataSafety.purposes.length).toBeGreaterThan(0);
        expect(c.leavesDevice).toBe(true);
      }
    }
  });

  test('category ids and names are unique', () => {
    const ids = inventory.categories.map((c) => c.id);
    const names = inventory.categories.map((c) => c.name);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(names).size).toBe(names.length);
  });

  test('data only goes to processors the inventory lists', () => {
    for (const c of inventory.categories) {
      for (const r of c.recipients) expect(processorIds).toContain(r);
    }
  });

  test('every package the app ships is listed, with the processor it sends data to or "none"', () => {
    expect(Object.keys(inventory.packages).sort()).toEqual(Object.keys(pkg.dependencies).sort());
    for (const [name, sendsTo] of Object.entries(inventory.packages)) {
      if (sendsTo !== 'none' && !processorIds.includes(sendsTo)) {
        throw new Error(
          `${name} sends data to "${sendsTo}", which is not a processor in the inventory`,
        );
      }
    }
  });

  test('every protection the documents promise is listed, with where it is promised', () => {
    expect(inventory.protections.length).toBeGreaterThan(0);
    const ids = inventory.protections.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const protection of inventory.protections) {
      expect(protection.promise.trim()).not.toBe('');
      expect(['planned', 'live']).toContain(protection.status);
      expect(protection.where.length).toBeGreaterThan(0);
      for (const file of protection.where) expect(existsSync(join(legal, file))).toBe(true);
    }
  });

  test('matches app.json: name, Android permissions and backups', () => {
    const android = appJson.expo.android ?? {};
    expect(appJson.expo.name).toBe(inventory.app.name);
    expect([...(android.blockedPermissions ?? [])].sort()).toEqual(
      [...inventory.android.blockedPermissions].sort(),
    );
    expect(android.allowBackup).toBe(inventory.android.allowBackup);
    for (const permission of android.permissions ?? [])
      expect(inventory.android.permissions).toContain(permission);
    for (const permission of inventory.android.permissions) {
      expect(inventory.android.blockedPermissions).not.toContain(permission);
    }
    if (inventory.app.androidPackage) expect(android.package).toBe(inventory.app.androidPackage);
  });
});

describe('the legal documents', () => {
  test('the privacy policy names every category in the inventory', () => {
    const policy = doc('privacy-policy.md');
    const missing = inventory.categories.filter((c) => !row(policy, c.name)).map((c) => c.name);
    expect(missing).toEqual([]);
  });

  test('the Data safety answers give each category its Play type and purposes, or say why it is not declared', () => {
    const answers = doc('data-safety.md');
    for (const c of inventory.categories) {
      const line = row(answers, c.name);
      if (!line) throw new Error(`data-safety.md has no row for "${c.name}"`);
      if (c.playDataSafety) {
        const cells = line.split('|').map((cell) => cell.trim());
        expect(cells[2]).toContain(c.playDataSafety.type);
        expect(cells[3]).toBe(c.playDataSafety.collected ? 'Yes' : 'No');
        expect(cells[4]).toBe(c.playDataSafety.shared ? 'Yes' : 'No');
        expect(cells[5]).toBe(c.required ? 'Required' : 'Optional');
        for (const purpose of c.playDataSafety.purposes) expect(cells[6]).toContain(purpose);
      }
    }
  });

  test('every processor is named in the privacy policy and the processors list', () => {
    for (const p of inventory.processors) {
      expect(doc('privacy-policy.md')).toContain(p.name);
      expect(doc('processors.md')).toContain(p.name);
    }
  });

  test('the publisher and contact are the same everywhere', () => {
    for (const name of [...PUBLISHED, 'database-definitions.md']) {
      expect(doc(name)).toContain(inventory.publisher.contactEmail);
    }
    // No other email address anywhere in the legal documents, so a change of address can't be half done.
    for (const name of readdirSync(legal).filter((f) => f.endsWith('.md') || f.endsWith('.json'))) {
      for (const [email] of doc(name).matchAll(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g)) {
        if (email !== inventory.publisher.contactEmail)
          throw new Error(`${name} has another email: ${email}`);
      }
    }
    for (const name of [
      'privacy-policy.md',
      'terms-of-service.md',
      'child-safety-standards.md',
      'account-deletion.md',
    ]) {
      expect(doc(name)).toContain(inventory.publisher.name);
    }
    expect(doc('child-safety-standards.md')).toContain(
      `**Child safety contact:** ${inventory.publisher.childSafetyContact}`,
    );
    expect(read(root, 'LICENSE')).toContain(inventory.publisher.name);
  });

  test('the minimum age is the same everywhere', () => {
    for (const name of ['privacy-policy.md', 'terms-of-service.md', 'child-safety-standards.md']) {
      expect(doc(name)).toContain(`at least ${inventory.app.minimumAge}`);
    }
  });

  test('published pages say they are drafts until a lawyer has reviewed them', () => {
    if (inventory.status.lawyerReviewed) return;
    for (const name of PUBLISHED) expect(doc(name)).toMatch(/^> \*\*Draft, not in force\.\*\*/m);
  });

  test('every relative link in the legal documents points to a file that exists', () => {
    const broken: string[] = [];
    for (const name of readdirSync(legal).filter((f) => f.endsWith('.md'))) {
      for (const match of doc(name).matchAll(/\]\(([^)#\s]+)(#[^)]*)?\)/g)) {
        const target = match[1];
        if (/^[a-z]+:/i.test(target)) continue;
        if (!existsSync(resolve(dirname(join(legal, name)), target)))
          broken.push(`${name} → ${target}`);
      }
    }
    expect(broken).toEqual([]);
  });

  test('the code is not open source', () => {
    expect(pkg.private).toBe(true);
    expect(pkg.license).toBe('UNLICENSED');
  });
});
