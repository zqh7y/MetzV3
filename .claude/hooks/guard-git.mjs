#!/usr/bin/env node
// Claude Code hook (PreToolUse, Bash), set up in .claude/settings.json. It holds Claude to the git
// rules in CLAUDE.md even when an instruction is forgotten:
//
//   - The git hooks are never bypassed: no --no-verify, no `commit -n`, no core.hooksPath pointed
//     anywhere but .githooks.
//   - Commits are by the owner alone: no Co-Authored-By or Claude-Session lines.
//   - A force push, or deleting a branch, waits for the owner's yes. Without GitHub Pro a private
//     repository can't protect `main`, so this is what stands in for that.
//
// It is a guard rail against mistakes, not a sandbox: a determined command can still get past a
// parser this size (an existing git alias, a script file). Where it can't tell, it asks the owner.
// It reads the hook's JSON on stdin and prints a permission decision. Input it can't read is let
// through: the git hooks and CI still stand behind it. Tested in __tests__/claude/guard-git-test.ts.
import { readFileSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const OPERATORS = new Set(['&&', '||', ';', '|', '&', '\n', '(', ')']);

// Splits a shell command into segments of words. Handles quotes, $'...', backslashes, and splits at
// operators, subshells and backticks, so a git command inside $(...) or `...` is its own segment. It
// doesn't need to be a full shell parser, only good enough to find git and its arguments.
export function segments(command) {
  const result = [];
  let words = [];
  let word = '';
  let inWord = false;
  const endWord = () => {
    if (inWord) words.push(word);
    word = '';
    inWord = false;
  };
  const endSegment = () => {
    endWord();
    if (words.length) result.push(words);
    words = [];
  };
  for (let i = 0; i < command.length; i++) {
    const c = command[i];
    if (c === '$' && command[i + 1] === "'") {
      continue; // $'...' is read as a single-quoted string; escapes inside it make the hook ask
    } else if (c === "'") {
      const close = command.indexOf("'", i + 1);
      const end = close < 0 ? command.length : close;
      word += command.slice(i + 1, end);
      inWord = true;
      i = end;
    } else if (c === '"') {
      let j = i + 1;
      while (j < command.length && command[j] !== '"') {
        if (command[j] === '\\' && j + 1 < command.length) j++;
        word += command[j];
        j++;
      }
      inWord = true;
      i = j;
    } else if (c === '\\' && i + 1 < command.length) {
      if (command[i + 1] !== '\n') word += command[i + 1];
      inWord = true;
      i++;
    } else if (c === '\n' || c === ';' || c === '(' || c === ')' || c === '`') {
      endSegment();
    } else if (c === '&' || c === '|') {
      if (command[i + 1] === c) i++;
      endSegment();
    } else if (c === ' ' || c === '\t') {
      endWord();
    } else {
      word += c;
      inWord = true;
    }
  }
  endSegment();
  return result.filter((s) => !(s.length === 1 && OPERATORS.has(s[0])));
}

// git's own options that take a value in the next word.
const GIT_VALUE_OPTIONS = new Set([
  '-c',
  '-C',
  '--git-dir',
  '--work-tree',
  '--namespace',
  '--config-env',
  '--attr-source',
  '--super-prefix',
]);
// `git commit` short options that take a value (attached or in the next word).
const COMMIT_VALUE_LETTERS = new Set(['m', 'F', 'C', 'c', 't', 'S', 'u']);
const COMMIT_VALUE_LONG =
  /^--(message|file|reuse-message|reedit-message|template|author|date|trailer|fixup|squash|cleanup|pathspec-from-file)$/;

const isGitWord = (w) => {
  const lower = w.toLowerCase();
  return lower === 'git' || lower === 'git.exe' || /[/\\]git(\.exe)?$/.test(lower);
};

// Reads one segment: the git subcommand, its arguments, and any -c settings. Null if it isn't git.
export function parseGit(words) {
  const at = words.findIndex(isGitWord);
  if (at < 0) return null;
  const config = [];
  const globals = [];
  let i = at + 1;
  while (i < words.length && words[i].startsWith('-')) {
    const option = words[i];
    const takesValue = GIT_VALUE_OPTIONS.has(option) && i + 1 < words.length;
    globals.push(takesValue ? `${option}=${words[i + 1]}` : option);
    if (option === '-c' && takesValue) config.push(words[i + 1]);
    if (option.startsWith('-c') && option.length > 2 && !option.startsWith('--')) {
      config.push(option.slice(2));
    }
    i += takesValue ? 2 : 1;
  }
  return { subcommand: (words[i] ?? '').toLowerCase(), args: words.slice(i + 1), config, globals };
}

// git accepts any unambiguous start of a long option (--no-veri for --no-verify). Treat a start of
// at least `min` characters as the option itself: an ambiguous one fails in git anyway.
function isLong(arg, full, min) {
  const name = arg.split('=')[0];
  return name === full || (name.startsWith('--') && name.length >= min && full.startsWith(name));
}

function commitSkipsHooks(args) {
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') return false;
    if (isLong(a, '--no-verify', 6)) return true;
    if (/^-[A-Za-z]+$/.test(a)) {
      for (let k = 1; k < a.length; k++) {
        if (a[k] === 'n') return true;
        if (COMMIT_VALUE_LETTERS.has(a[k])) {
          if (k === a.length - 1 && a[k] !== 'S' && a[k] !== 'u') i++;
          break;
        }
      }
    } else if (COMMIT_VALUE_LONG.test(a)) {
      i++;
    }
  }
  return false;
}

// The commit message text a commit or merge is given on the command line (-m, --message, --trailer).
function messageTexts(args) {
  const texts = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') break;
    if ((a === '--message' || a === '--trailer') && i + 1 < args.length) texts.push(args[++i]);
    else if (a.startsWith('--message=') || a.startsWith('--trailer=')) {
      texts.push(a.slice(a.indexOf('=') + 1));
    } else if (/^-[A-Za-z]+/.test(a) && !a.startsWith('--')) {
      for (let k = 1; k < a.length; k++) {
        if (!COMMIT_VALUE_LETTERS.has(a[k])) continue;
        if (a[k] === 'm') {
          if (k < a.length - 1) texts.push(a.slice(k + 1));
          else if (i + 1 < args.length) texts.push(args[++i]);
        } else if (k === a.length - 1 && a[k] !== 'S' && a[k] !== 'u') {
          i++;
        }
        break;
      }
    }
  }
  return texts;
}

// The message files a commit reads (-F file, --file=file). '-' means the message comes from stdin.
function messageFiles(args) {
  const files = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') break;
    if ((a === '-F' || a === '--file') && i + 1 < args.length) files.push(args[++i]);
    else if (a.startsWith('--file=')) files.push(a.slice('--file='.length));
    else if (/^-[A-Za-z]*F.+$/.test(a)) files.push(a.slice(a.indexOf('F') + 1));
    else if (/^-[A-Za-z]*F$/.test(a) && i + 1 < args.length) files.push(args[++i]);
  }
  return files;
}

const PUSH_REWRITES = [
  ['--force', 4],
  ['--force-with-lease', 4],
  ['--force-if-includes', 4],
  ['--mirror', 4],
  ['--delete', 4],
  ['--prune', 5],
];

function pushIsForced(args) {
  for (const a of args) {
    if (a === '--') break;
    if (PUSH_REWRITES.some(([full, min]) => isLong(a, full, min))) return true;
    if (/^-[A-Za-z]+$/.test(a) && /[fd]/.test(a)) return true;
    if (!a.startsWith('-') && (a.startsWith('+') || a.startsWith(':'))) return true;
  }
  return false;
}

function branchIsDeleted(args) {
  return args.some((a) => isLong(a, '--delete', 4) || (/^-[A-Za-z]+$/.test(a) && /[dD]/.test(a)));
}

const HOOKS_PATH = /^core\.hookspath$/i;
const ALLOWED_HOOKS_PATH = '.githooks';

function changesHooksPath(git) {
  if (git.globals.some((g) => g.startsWith('--config-env') && /hookspath/i.test(g))) return true;
  for (const setting of git.config) {
    const [key, ...rest] = setting.split('=');
    if (HOOKS_PATH.test(key) && rest.join('=') !== ALLOWED_HOOKS_PATH) return true;
  }
  if (git.subcommand !== 'config') return false;
  const args = git.args;
  const flags = args.filter((a) => a.startsWith('-'));
  const words = args.filter((a) => !a.startsWith('-'));
  // Removing the whole [core] section removes the setting too.
  const removes = args.findIndex((a) => isLong(a, '--remove-section', 5));
  if (removes >= 0) {
    const section = args[removes].includes('=') ? args[removes].split('=')[1] : args[removes + 1];
    if (/^core$/i.test(section ?? '')) return true;
  }
  const at = args.findIndex((a) => HOOKS_PATH.test(a));
  if (at < 0) return false;
  if (flags.some((f) => /^--(unset|unset-all|edit)$/.test(f)) || words[0] === 'unset') return true;
  if (flags.some((f) => /^(--get|--get-all|--get-regexp|--list|-l|--show-origin)$/.test(f))) {
    return false;
  }
  if (words[0] === 'get' || words[0] === 'list') return false;
  const value = args.slice(at + 1).find((a) => !a.startsWith('-'));
  return value !== undefined && value !== ALLOWED_HOOKS_PATH;
}

const deny = (reason) => ({ decision: 'deny', reason });
const ask = (reason) => ({ decision: 'ask', reason });

function readQuietly(path) {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    return '';
  }
}

// A trailer line in a commit message, or a --trailer value.
const TRAILER_LINE = /^\s*(co-authored-by|claude-session)\s*[:=]/im;
const SHELLS = /^(?:.*[/\\])?(sh|bash|zsh|dash|ksh)(\.exe)?$/i;

function decideSegments(command, cwd, depth) {
  for (const words of segments(command)) {
    // A command run by another shell or by eval is checked as a command of its own.
    const shell = words.findIndex((w) => SHELLS.test(w));
    if (shell >= 0 && depth < 3) {
      const flag = words.findIndex((w, k) => k > shell && /^-[a-z]*c[a-z]*$/.test(w));
      if (flag >= 0 && flag + 1 < words.length) {
        const inner = decideSegments(words[flag + 1], cwd, depth + 1);
        if (inner) return inner;
      }
    }
    const evalAt = words.indexOf('eval');
    if (evalAt >= 0 && depth < 3) {
      const inner = decideSegments(words.slice(evalAt + 1).join(' '), cwd, depth + 1);
      if (inner) return inner;
    }

    const git = parseGit(words);
    if (!git) continue;
    if (changesHooksPath(git)) {
      return deny(
        `CLAUDE.md: never bypass the git hooks. core.hooksPath stays "${ALLOWED_HOOKS_PATH}".`,
      );
    }
    if (git.config.some((c) => /^(alias|include|includeif)\./i.test(c))) {
      return ask(
        'This git command defines an alias or includes a config file on the fly, which can hide what it runs. The owner has to approve it.',
      );
    }
    if (git.subcommand === 'commit' || git.subcommand === 'merge') {
      if (git.subcommand === 'commit' && commitSkipsHooks(git.args)) {
        return deny(
          'CLAUDE.md: never bypass the git hooks (--no-verify or -n). Fix what the hook reports instead.',
        );
      }
      const files = messageFiles(git.args);
      const texts = [
        ...messageTexts(git.args),
        ...files.filter((f) => f !== '-').map((f) => readQuietly(resolve(cwd, f))),
        // A message read from stdin (a heredoc) is somewhere in the command itself.
        ...(files.includes('-') ? [command] : []),
      ];
      if (texts.some((text) => TRAILER_LINE.test(text))) {
        return deny(
          'CLAUDE.md: commits are authored by the owner alone, with no Co-Authored-By or Claude-Session lines. Remove them from the message.',
        );
      }
    }
    if (git.subcommand === 'push') {
      if (git.args.some((a) => isLong(a, '--no-verify', 6))) {
        return deny(
          'CLAUDE.md: never bypass the git hooks (--no-verify). Fix what the pre-push hook reports instead.',
        );
      }
      if (pushIsForced(git.args)) {
        return ask(
          'This push can rewrite or delete history on GitHub (force, delete, mirror, prune or a +/: refspec). The owner has to approve it.',
        );
      }
    }
    if (git.subcommand === 'branch' && branchIsDeleted(git.args)) {
      return ask('This deletes a branch. The owner has to approve it.');
    }
    if (
      git.subcommand === 'config' &&
      git.args.some((a) => /^(alias|include|includeif)\./i.test(a))
    ) {
      return ask(
        'This changes a git alias or included config file, which can hide what git runs. The owner has to approve it.',
      );
    }
  }
  return null;
}

export function decide(command, cwd = process.cwd()) {
  if (typeof command !== 'string') return null;
  // Quotes and backslashes removed, so `g''it` or `core.hooks"P"ath` can't hide what they are.
  const plain = command.replace(/['"\\]/g, '');
  if (/GIT_CONFIG_(PARAMETERS|COUNT|KEY|VALUE)/i.test(plain)) {
    if (/hookspath/i.test(plain)) {
      return deny(
        'CLAUDE.md: never bypass the git hooks (core.hooksPath set through the environment).',
      );
    }
    return ask(
      'This sets git configuration through environment variables, which can change how git runs. The owner has to approve it.',
    );
  }
  if (!/git/i.test(plain)) return null;
  const found = decideSegments(command, cwd, 0);
  if (found) return found;
  if (/\$'/.test(command)) {
    return ask(
      "This git command uses $'...' quoting, which the safety hook can't read reliably. The owner has to approve it.",
    );
  }
  return null;
}

function main() {
  let input;
  try {
    input = JSON.parse(readFileSync(0, 'utf8'));
  } catch {
    return;
  }
  const result = decide(input?.tool_input?.command, input?.cwd || process.cwd());
  if (!result) return;
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: result.decision,
        permissionDecisionReason: result.reason,
      },
    }),
  );
}

function isMain() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return process.argv[1].endsWith('guard-git.mjs');
  }
}

if (isMain()) main();
