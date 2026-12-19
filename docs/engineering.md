# How Metz is built and shipped

The tools, environments and routines behind the app. The rules for what code must do are in
[`CLAUDE.md`](../CLAUDE.md); what Google Play and the law require is in
[`google-play-launch.md`](google-play-launch.md).

## Tools

| Tool | What it does here | Where it is set up |
|---|---|---|
| Git and GitHub | Code and its history. `main` is always releasable | `.gitattributes`, `.github/CODEOWNERS` |
| Git hooks | Before a commit: refuses `.env` files, scans for secrets. Before a push: types, lint, tests | `.githooks/`, turned on by `npm install` |
| GitHub Actions | The same checks, plus the database and the whole-history secret scan, on every push to `main` and every pull request | `.github/workflows/checks.yml` |
| Dependabot | Security updates for npm, GitHub Actions and the dev container | `.github/dependabot.yml` |
| gitleaks | Secret scanning, with an extra rule for Supabase secret keys | `.gitleaks.toml` |
| TypeScript, ESLint, Prettier | Types, mistakes and formatting. `npm run format` fixes formatting | `tsconfig.json`, `eslint.config.js`, `.prettierrc.json` |
| Jest | Unit tests | `__tests__/` |
| Docker | Runs the local Supabase stack (`npx supabase start`), and the dev container | Docker Desktop, or the dev container |
| Dev container | A ready Linux environment with Node 22 and Docker, in VS Code or GitHub Codespaces | `.devcontainer/` |
| Supabase CLI | Local database, migrations, database tests, lint and security checks | `supabase/` |
| pgTAP | Database tests: row level security, grants, functions | `supabase/tests/database/` |
| EAS Build and Submit | Android builds in the cloud, and uploads to Google Play | `eas.json` |
| Claude Code | A hook that blocks skipping git hooks, changing `core.hooksPath` and co-author lines, and asks before a force push; skills and review agents for the project's checks. Loads in sessions opened in this repository | `.claude/` (listed in `CLAUDE.md`) |
| Release check | Lists what still blocks a release: legal placeholders and drafts, the lawyer's review, unbuilt features, protections the documents promise that aren't built (the inventory's `protections`), the Android permissions Expo generates. Not in CI: it fails until launch. Its permissions part (`--permissions-only`) does run on every push, through `__tests__/docs/permissions-test.ts` | `scripts/release-check.mjs`, `npm run release:check` |

The app itself does not run in Docker: it runs on phones. Docker runs what the app talks to (the
local Supabase stack) and, if you want it, the whole development environment.

## Commands

```bash
npm install            # also turns on the git hooks
npm run check          # types, lint and formatting, unit tests (what the pre-push hook runs)
npm run format         # fix formatting
npx supabase start     # local Supabase (needs Docker)
npx supabase test db   # database tests
npx expo start         # dev server
```

## Environments

| | Database | Build profile (`eas.json`) | EAS environment | Who installs it |
|---|---|---|---|---|
| Local | `npx supabase start` | `development` (dev client) | development | You |
| Demo | None: a pretend backend on the phone (`src/lib/preview-backend.ts`) | `demo` (APK) | preview | The owner, to try the app |
| Staging | A separate hosted Supabase project | `preview` (APK) | preview | Testers |
| Production | The production Supabase project | `production` (AAB) | production | Google Play |

- The `demo` build answers its made-up Supabase address (`https://metz-preview.invalid`, which never
  resolves) with the pretend backend the online preview uses: any email signs up (any 6 digits as the
  code), the AI is simple rules, and accounts and meetings stay on the phone. Its package is
  `com.zqh7y.metz.test`, never for Google Play. `app.config.ts` takes the made-up address only in a
  build whose package ends in `.test` and that isn't production, and stops a production build that
  still has the test package (or none): the final package name goes in `app.json` first. (When it
  does, the demo build needs its own `.test` package in `app.config.ts`; a test fails until then.) Build it with `EAS_NO_VCS=1 npx eas-cli@latest build -p android --profile demo`.
- Staging and production are separate Supabase projects, so tests never touch real people's data.
- Each EAS environment holds `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for its
  project (`npx eas-cli@latest env:create`). Only those two: a secret key stops the build (`app.config.ts`).
- Database changes reach a hosted project only through migrations: `npx supabase db push`, staging first.

## Branches, commits and reviews

- `main` is always releasable. Work happens on short branches (`feature/...`, `fix/...`) and reaches
  `main` through a pull request whose checks pass. The pull request template is the checklist.
- One change per commit, with a message that says what it does in the imperative ("Add meeting reports").
- Commits are authored by the owner alone, with no co-author lines.

## Releases

1. `expo.version` in `app.json` is the version people see (1.0.0, 1.1.0...). The build number is kept
   by EAS (`appVersionSource: remote`) and goes up on every production build.
2. `npx eas-cli@latest build --platform android --profile production`
3. `npx eas-cli@latest submit --platform android --profile production` uploads it to the internal
   testing track as a draft. The app must already exist in Play Console, and EAS needs a Google Service
   Account key ([Expo's guide](https://docs.expo.dev/submit/android/)).
4. Test it, then promote it in Play Console: internal, closed testing (12 testers for 14 days, see the
   launch checklist), then production.

## GitHub settings only the owner can change

- The repository is private (done).
- A ruleset for `main` (needs GitHub Pro for a private repository on a personal account): require a
  pull request, require the checks App, Secret scan and Database to pass, block force pushes and
  deletion. Working alone, don't require an approving review: GitHub doesn't let you approve your own
  pull request. Without Pro, the git hooks and CI are the safety net.
- Security: turn on private vulnerability reporting (`SECURITY.md` points to it), Dependabot alerts and
  Dependabot security updates.

## Not set up yet, on purpose

Each of these collects data or changes what ships, so the privacy policy and the Data safety answers
come first:

- Crash reporting (for example Sentry).
- Over-the-air updates (EAS Update).
- Analytics: none planned.
