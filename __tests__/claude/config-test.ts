// The Claude Code setup in .claude/ only helps if Claude Code can load it. A skill or agent with a
// broken header is silently skipped, so these tests check every header, link and hook path.
import { existsSync, readdirSync, readFileSync } from 'fs';
import { dirname, join, resolve } from 'path';

const root = join(__dirname, '..', '..');
const claude = join(root, '.claude');

/** The `key: value` lines between the opening and closing `---` of a markdown file. */
function frontmatter(file: string): Record<string, string> {
  const text = readFileSync(file, 'utf8');
  const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (!match) throw new Error(`${file} has no frontmatter`);
  const fields: Record<string, string> = {};
  for (const line of match[1].split('\n')) {
    const colon = line.indexOf(':');
    if (colon > 0) fields[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
  }
  return fields;
}

function relativeLinks(file: string): string[] {
  const text = readFileSync(file, 'utf8');
  return [...text.matchAll(/\]\(([^)#\s]+)(#[^)]*)?\)/g)]
    .map((m) => m[1])
    .filter((target) => !/^[a-z]+:/i.test(target))
    .map((target) => resolve(dirname(file), target));
}

const skills = readdirSync(join(claude, 'skills'));
const agents = readdirSync(join(claude, 'agents')).filter((f) => f.endsWith('.md'));

test('finds the skills and agents', () => {
  expect(skills.sort()).toEqual([
    'db-change',
    'done-check',
    'feature-safety',
    'privacy-sync',
    'ship',
  ]);
  expect(agents.sort()).toEqual(['privacy-reviewer.md', 'security-reviewer.md', 'test-skeptic.md']);
});

test.each(skills)('skill %s has a valid header and working links', (skill) => {
  const file = join(claude, 'skills', skill, 'SKILL.md');
  const fields = frontmatter(file);
  expect(fields.name).toBe(skill);
  expect(fields.description.length).toBeGreaterThan(50);
  expect(fields.description.length).toBeLessThanOrEqual(1536);
  expect(readFileSync(file, 'utf8').split('\n').length).toBeLessThan(500);
  expect(relativeLinks(file).filter((target) => !existsSync(target))).toEqual([]);
});

test.each(agents)('agent %s has a valid header', (agent) => {
  const fields = frontmatter(join(claude, 'agents', agent));
  expect(fields.name).toBe(agent.replace(/\.md$/, ''));
  expect(fields.name).not.toContain(':');
  expect(fields.description.length).toBeGreaterThan(50);
  const known = ['Read', 'Grep', 'Glob', 'Bash', 'Edit', 'Write'];
  for (const tool of fields.tools.split(',').map((t) => t.trim())) expect(known).toContain(tool);
});

test('reviewer agents cannot edit files', () => {
  for (const agent of ['security-reviewer.md', 'privacy-reviewer.md']) {
    const tools = frontmatter(join(claude, 'agents', agent)).tools;
    expect(tools).not.toMatch(/Edit|Write/);
  }
});

test('the ship skill runs only when asked', () => {
  expect(frontmatter(join(claude, 'skills', 'ship', 'SKILL.md'))['disable-model-invocation']).toBe(
    'true',
  );
});

test('the settings file is valid and its hook script exists', () => {
  const settings = JSON.parse(readFileSync(join(claude, 'settings.json'), 'utf8'));
  const commands: string[] = settings.hooks.PreToolUse.flatMap(
    (entry: { hooks: { command: string }[] }) => entry.hooks.map((hook) => hook.command),
  );
  expect(commands.length).toBeGreaterThan(0);
  for (const command of commands) {
    const script = /\$CLAUDE_PROJECT_DIR\/([^"]+)/.exec(command)?.[1];
    expect(script && existsSync(join(root, script))).toBeTruthy();
  }
});

test('CLAUDE.md names every skill and agent, and its imports exist', () => {
  const text = readFileSync(join(root, 'CLAUDE.md'), 'utf8');
  for (const name of [...skills, ...agents.map((a) => a.replace(/\.md$/, ''))])
    expect(text).toContain(`\`${name}\``);
  for (const [, path] of text.matchAll(/^@(\S+)$/gm))
    expect(existsSync(join(root, path))).toBe(true);
});
