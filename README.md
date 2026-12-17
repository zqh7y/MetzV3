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
| `supabase/` | Supabase config, and later migrations, functions and seed data |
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
npx tsc --noEmit
npx expo lint
npx expo-doctor
```
