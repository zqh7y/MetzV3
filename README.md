# Metz V3

A fresh start for Metz: an app for meeting people near you, in real life.

This is the empty starting point. No screens or features yet, just the stack wired up.

## Stack

| Part | Tech |
|---|---|
| App | Expo SDK 58, React Native, TypeScript (strict), Expo Router |
| Backend | Supabase: Postgres, Auth, Realtime, Storage |
| Session storage | Encrypted on the phone: AES-256-GCM (`expo-crypto`), key in the Keychain/Keystore (`expo-secure-store`), ciphertext in `expo-sqlite` localStorage |

Every technology and package, what it does and why it was chosen: [`docs/project/tech-stack.md`](docs/project/tech-stack.md).

## Layout

| Path | What it is |
|---|---|
| `src/app/` | Screens and layouts. Every file here is a route |
| `src/lib/supabase.ts` | The Supabase client |
| `src/lib/auth-storage.ts` | The encrypted login session |
| `supabase/` | Supabase config, migrations and database tests |
| `__tests__/` | Unit tests |
| `scripts/test-db-local.sh` | Runs the database tests without Docker |
| `scripts/release-check.mjs` | Lists what still blocks a release (`npm run release:check`) |
| `.github/` | Automatic checks, Dependabot, code owners, pull request and issue templates |
| `.githooks/` | Git hooks: secret scan before a commit, checks before a push |
| `.devcontainer/` | A ready development environment (Node 22, Docker) for VS Code or Codespaces |
| `app.config.ts` | Stops any build that would ship a secret key |
| `eas.json` | Build profiles (development, preview, production) and Google Play upload |
| `.env.example` | The environment variables the app needs |
| `CLAUDE.md` | Project rules: security, checks, and what "done" means |
| `.claude/` | Claude Code settings: a git safety hook, skills (`done-check`, `db-change`, `privacy-sync`, `feature-safety`, `ship`) and review agents |
| `docs/project/` | For anyone new, including new Claude sessions: what Metz is, where it stands, how it fits together, the tech stack, every decision |
| `docs/legal/` | Legal drafts (privacy policy, terms, child safety, account deletion, Data safety answers and more) and the data inventory a test keeps them matched to. Not reviewed by a lawyer |
| `docs/engineering.md` | Tools, environments, branches and releases |
| `docs/google-play-launch.md` | What Google Play and the law require before launch, and what's done |
| `SECURITY.md` | How to report a security problem |
| `LICENSE` | Proprietary: all rights reserved |

Code that isn't a screen (components, hooks, helpers) goes in `src/`, outside `src/app/`.

## Running it

```bash
npm install
cp .env.example .env.local   # fill in your Supabase URL and publishable key
npx expo start
```

## Local Supabase (optional)

Needs Docker.

```bash
npx supabase start
npx supabase status   # prints the local URL and publishable key for .env.local
```

## Checks

```bash
npm run check                                # types, lint and formatting, unit tests (legal docs included)
npx expo-doctor
npx supabase start && npx supabase test db   # database security tests (needs Docker)
npx supabase db lint --schema public --fail-on error
npx supabase issues --type security --fail-on warning
scripts/test-db-local.sh                     # the database tests without Docker (local Postgres + pgTAP)
```

`npm install` turns on the git hooks: a commit is refused if it contains an `.env` file or a secret
(install [gitleaks](https://github.com/gitleaks/gitleaks#installing) for the secret scan), and a push
runs `npm run check` first. [`docs/engineering.md`](docs/engineering.md) has the rest of the tooling.

GitHub Actions runs all of these, a web build, a dependency audit and a secret scan of the
whole history on every push to `main` and every pull request.

## Security

The rules every change follows are in `CLAUDE.md`. In short:

- The login session is encrypted on the phone (AES-256-GCM, key in the Keychain/Keystore).
- The database grants nothing by default; every table needs row level security, and tests check it.
- The app only ever holds the Supabase publishable key. A secret key stops the build, and the app refuses to
  start with one.
- Android asks only for internet and vibration; biometrics, storage and "draw over other apps" are blocked.
- Android cloud backups are off. Phone-to-phone transfers (Android 12+) ignore that switch, so transfer
  rules leave the session and its keys out as well. A restored or transferred phone starts signed out.
