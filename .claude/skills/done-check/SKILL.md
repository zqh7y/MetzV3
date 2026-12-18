---
name: done-check
description: Runs Metz's full definition of done and reports the result honestly, failures included. Use before saying any change is done, before every commit, and whenever the owner asks to check or double-check everything.
---

# Definition of done

Run every step that applies, in this order. Stop at a failure, fix it, and start that step again.
Report **every** step: passed, failed (with the output), or not run (with the reason).

## 1. Types, lint, health

```bash
npm run typecheck
npx expo lint
npx prettier --check .
npx expo-doctor
```

## 2. Tests

```bash
npm test
```

If any SQL under `supabase/` changed, the database tests too (see the `db-change` skill for the commands,
with Docker or without). Every **new** test must have been seen failing once: say which ones and how.

## 3. Database lint and security advisor (if SQL changed)

```bash
npx supabase db lint --schema public --fail-on error
npx supabase issues --type security --fail-on warning
```

Once a hosted project exists, also `npx supabase issues --type security --remote`: no new warnings.

## 4. Dependencies and secrets

```bash
npm audit --audit-level=high
gitleaks git --redact --no-banner .   # if gitleaks is installed; CI runs it on every push
```

## 5. Legal and docs in step

- If the change touches data, permissions, packages or a company that receives data: the `privacy-sync`
  skill was followed and `__tests__/docs/legal-test.ts` passes.
- `node scripts/release-check.mjs` still runs (it is expected to list blockers until launch).
- `docs/project/status.md` says what changed; `docs/project/decisions.md` has any new decision;
  `docs/project/tech-stack.md` has any new package.

## 6. Second review

- Re-read the whole diff (`git diff` and new files) against CLAUDE.md's security rules.
- Anything touching auth, RLS, database functions, storage or personal data: run the `security-reviewer`
  agent on the diff. Legal or data changes: the `privacy-reviewer` agent. New tests: the `test-skeptic`
  agent. Give them the code, not your conclusion. Fix what they confirm, or say why not.

## 7. What the user sees

If the change affects what the user sees, the web export still builds and loads. A release build
refuses a Supabase URL without https, so the export gets an https placeholder:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://metz-ci.invalid EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_ci_placeholder \
  npx expo export --platform web --output-dir /tmp/metz-web
```

## The report

A short table: each step, its result, and anything not run with why. Then what was **not** checked
(for example: no real phone, no hosted project). Never write "no bugs", "fully secure" or "can't be
sued". Say what was checked.
