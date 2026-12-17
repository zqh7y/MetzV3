// The Claude Code hook in .claude/hooks/guard-git.mjs, run the way Claude Code runs it: JSON on
// stdin, a permission decision (or nothing) on stdout.
import { spawnSync } from 'child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

const script = join(__dirname, '..', '..', '.claude', 'hooks', 'guard-git.mjs');

function run(stdin: string) {
  const result = spawnSync(process.execPath, [script], { input: stdin, encoding: 'utf8' });
  expect(result.status).toBe(0);
  return result.stdout;
}

function decision(command: string, cwd?: string) {
  const out = run(JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd }));
  if (!out) return 'allow';
  const parsed = JSON.parse(out);
  expect(parsed.hookSpecificOutput.hookEventName).toBe('PreToolUse');
  expect(parsed.hookSpecificOutput.permissionDecisionReason).toEqual(expect.any(String));
  return parsed.hookSpecificOutput.permissionDecision as string;
}

describe('refuses what CLAUDE.md forbids', () => {
  test.each([
    'git commit --no-verify -m "Add x"',
    'git commit -n -m "Add x"',
    'git commit -anm "Add x"',
    'cd app && git commit --no-verify -m x',
    'git push --no-verify origin main',
    'git -c core.hooksPath=/dev/null commit -m x',
    'git config core.hooksPath /dev/null',
    'git config --unset core.hooksPath',
    'git --config-env=core.hooksPath=HOOKS commit -m x',
    'GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.hooksPath GIT_CONFIG_VALUE_0=/tmp git commit -m x',
    'git commit -m "Add x\n\nCo-Authored-By: Claude <noreply@anthropic.com>"',
    "git commit -F - <<'EOF'\nAdd x\n\nClaude-Session: https://claude.ai/code/session_1\nEOF",
    'git commit --trailer "Co-authored-by: Someone <a@b.c>" -m x',
    'git merge feature -m "Merge\n\nCo-Authored-By: Claude <noreply@anthropic.com>"',
    'git commit -m x -m "Co-Authored-By: Claude <noreply@anthropic.com>"',
    'git commit --file=- <<EOF\nAdd x\n\nCo-Authored-By: Claude\nEOF',
    // Ways around a simple parser, each confirmed to skip a git hook in a real repository.
    "g''it commit --no-verify -m x",
    'GIT commit --no-verify -m x',
    'echo `git commit --no-verify -m x`',
    'echo $(git commit --no-verify -m x)',
    "git commit $'--no-verify' -m x",
    "sh -c 'git commit --no-verify -m x'",
    'bash -lc "git commit --no-verify -m x"',
    "eval 'git commit --no-verify -m x'",
    'git commit --no-veri -m x',
    'git push --no-veri origin main',
    'git --config-env core.hooksPath=HOME commit -m x',
    'git --attr-source HEAD commit --no-verify -m x',
    "GIT_CONFIG_PARAMETERS=\"'core.hooksPath'='/tmp'\" git commit -m x",
    'GIT_CONFIG_KEY_0=core.hooks"P"ath GIT_CONFIG_VALUE_0=/tmp git commit -m x',
    'git config unset core.hooksPath',
    'git config --remove-section core',
    'git config --remove-section=core',
  ])('%s', (command) => {
    expect(decision(command)).toBe('deny');
  });

  test('a co-author line in a message file', () => {
    const dir = mkdtempSync(join(tmpdir(), 'guard-git-'));
    try {
      writeFileSync(
        join(dir, 'msg.txt'),
        'Add x\n\nCo-Authored-By: Claude <noreply@anthropic.com>\n',
      );
      expect(decision('git commit -F msg.txt', dir)).toBe('deny');
      writeFileSync(join(dir, 'clean.txt'), 'Add x\n');
      expect(decision('git commit -F clean.txt', dir)).toBe('allow');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('asks the owner before history on GitHub can be rewritten', () => {
  test.each([
    'git push --force origin main',
    'git push -f',
    'git push --force-with-lease origin main',
    'git push origin +main',
    'git push origin --delete feature',
    'git push origin :feature',
    'git push -d origin feature',
    'git push --del origin feature',
    'git push --mirror',
    'git push --mirr',
    'git push --prune origin',
    'git branch -D feature',
    'git branch --delete feature',
    "git -c alias.ci='commit --no-verify' ci -m x",
    "git config alias.ci 'commit --no-verify'",
    'git config include.path ../other.gitconfig',
    'GIT_CONFIG_COUNT=1 git status',
    "git commit $'\\x2d-no-verify' -m x",
  ])('%s', (command) => {
    expect(decision(command)).toBe('ask');
  });
});

describe('lets ordinary work through', () => {
  test.each([
    'git status',
    'git commit -m "Fix the -n flag and --no-verify docs"',
    'git commit -am "Add meeting reports"',
    'git commit -m "-n"',
    'git commit -m --no-verify',
    "git commit -F - <<'EOF'\nAdd meeting reports\nEOF",
    'git push -u origin main',
    'git push origin main',
    'git config core.hooksPath .githooks',
    'git config --get core.hooksPath',
    'git config core.hooksPath',
    'git log --grep=Co-authored-by',
    'git commit -m "Add a hook that blocks Co-Authored-By trailers"',
    'git commit -m x && git log --grep=Claude-Session',
    'git config get core.hooksPath',
    'git config set core.hooksPath .githooks',
    'git branch -m old new',
    'git branch --list',
    'git push --progress origin main',
    'echo "no git here" | grep -c git',
    'npm test',
    'ls -la',
  ])('%s', (command) => {
    expect(decision(command)).toBe('allow');
  });

  test('input it cannot read', () => {
    expect(run('not json')).toBe('');
    expect(run(JSON.stringify({ tool_name: 'Bash', tool_input: {} }))).toBe('');
  });
});
