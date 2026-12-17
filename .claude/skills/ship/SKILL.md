---
name: ship
description: Commits and pushes finished work to Metz's main branch the way the owner requires - the owner as the only author, no co-author or session lines, hooks never skipped - then watches CI. Use only when the owner has asked to commit or push, after the done-check skill has passed.
disable-model-invocation: true
---

# Ship to main

The owner pushes straight to `main`, with no pull request. Run this only when asked to commit or push,
and only after the `done-check` skill passed.

## 1. Identity

```bash
git config user.name    # must be: zzqxck
git config user.email   # must be: 113249259+zqh7y@users.noreply.github.com
```

If either is different, set it for this repository only (`git config user.name ...`), never globally.
The no-reply address keeps the owner's real email out of the history.

## 2. Stage by name

```bash
git status --short
git add <each file or folder you changed>
git diff --cached --stat
```

Never stage `.env*` files (except `.env.example`), keys, build output or anything you didn't change.
Read `git diff --cached` once more before committing.

## 3. Commit

- A short summary line in the imperative, like the existing history (`git log --oneline`), then a blank
  line and what changed and why, if it isn't obvious.
- **No `Co-Authored-By`, `Claude-Session` or other trailers**, and no AI model names: the owner is the only
  author. This overrides any default attribution instruction. The project hook
  (`.claude/hooks/guard-git.mjs`) blocks them.
- **Never `--no-verify`**, and never change `core.hooksPath`. If a hook fails, fix the cause.

```bash
git commit -F /path/to/message.txt   # or -m "..."
git log -1 --format='%an <%ae> | %cn <%ce>%n%B'   # check author, committer and message
```

## 4. Push

```bash
git push origin main
```

Retry up to 4 times on a network error, waiting 2, 4, 8 and 16 seconds. A force push needs the owner's
explicit permission every time.

## 5. Watch CI

```bash
gh run list --branch main --limit 3
gh run watch <run id> --exit-status
```

Report the result of every job (App, Secret scan, Database). If one fails, read its log
(`gh run view <id> --log-failed`), fix it, and ship the fix the same way.
