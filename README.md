# Metz V3

A fresh start for Metz: an app for meeting people near you, in real life.

This is the empty starting point. No screens or features yet, just the stack wired up.

## Stack

| Part | Tech |
|---|---|
| App | Expo SDK 58, React Native, TypeScript (strict), Expo Router |
| Backend | Supabase: Postgres, Auth, Realtime, Storage |
| Session storage | `expo-sqlite` localStorage, as the Expo Supabase guide recommends |

## Layout

| Path | What it is |
|---|---|
| `src/app/` | Screens and layouts. Every file here is a route |
| `src/lib/supabase.ts` | The Supabase client |
| `supabase/` | Supabase config, migrations and database tests |
| `__tests__/` | Unit tests |
| `scripts/test-db-local.sh` | Runs the database tests without Docker |
| `.github/` | Automatic checks on every push, and Dependabot |
| `.env.example` | The environment variables the app needs |
| `CLAUDE.md` | Project rules: security, checks, and what "done" means |
| `docs/google-play-launch.md` | What Google Play and the law require before launch, and what's done |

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
npm run typecheck
npx expo lint
npm test
npx expo-doctor
npx supabase start && npx supabase test db   # database security tests (needs Docker)
scripts/test-db-local.sh                     # the same tests without Docker (local Postgres + pgTAP)
```

GitHub Actions runs all of these, a web build, a dependency audit and a secret scan on every push.

## Security

The rules every change follows are in `CLAUDE.md`. In short:

- The login session is encrypted on the phone (AES-256-GCM, key in the Keychain/Keystore).
- The database grants nothing by default; every table needs row level security, and tests check it.
- The app only ever holds the Supabase publishable key, and refuses to start with a secret one.
- Android app backups are off, so app data can't be copied off the phone through a backup.
