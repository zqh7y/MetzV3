# How Metz V3 fits together

## The picture

```mermaid
flowchart LR
    App["Metz app<br/>(Expo, on the phone)"] -- "HTTPS: publishable key<br/>+ the user's session" --> Auth["Supabase Auth"]
    App -- "HTTPS" --> DB[("Postgres<br/>row level security")]
    Auth --> DB
    EF["Edge Functions<br/>(later: anything needing a secret)"] --> DB
    App -.-> EF
```

- The app holds only the Supabase URL and the **publishable** key. Those are public by design: what a
  user may do is decided by their session and the database's rules, not by the key.
- Anything that needs a secret (a service key, a third-party API key) runs in an Edge Function, never in
  the app. None exist yet.

## The layers a request passes through

| # | Layer | Where | What it stops |
|---|---|---|---|
| 1 | Build guard | `app.config.ts` | A build that would ship a secret key |
| 2 | Start-up check | `src/lib/supabase-key.ts`, `src/lib/supabase.ts` | The app starting with a non-publishable key, or plain HTTP in a release build |
| 3 | Encrypted session | `src/lib/auth-storage.ts`, `src/lib/encrypted-storage.ts` | Reading the login session off the phone's storage or a backup |
| 4 | Supabase Auth | `supabase/config.jsonc` | Unconfirmed emails, weak passwords, brute force (rate limits) |
| 5 | Deny by default | `supabase/migrations/20261217120000_secure_defaults.sql` | New tables and functions being reachable before anyone writes their rules |
| 6 | Row level security | Each table's migration | Reading or changing rows that aren't yours |
| 7 | Tests and checks | `__tests__/`, `supabase/tests/`, `.github/workflows/checks.yml` | Any of the above quietly breaking |

## Where data lives

| Where | What, today | Planned |
|---|---|---|
| The phone | The encrypted login session, nothing else | Cached screens, nothing sensitive unencrypted |
| Supabase Auth | Nothing yet (no hosted project in use) | Email, password hash, sign-in times |
| Supabase database | No app tables yet | Profiles, meetings, attendance, reports, blocks |
| Logs | None of ours | Supabase keeps request logs; no personal data in anything we log |

What the app collects, why, and for how long is tracked in `docs/legal/data-inventory.json`.

## Code map

| Path | What goes there |
|---|---|
| `src/app/` | Screens. Every file is a route (Expo Router) |
| `src/lib/` | Code that isn't a screen: the Supabase client, storage, helpers |
| `supabase/migrations/` | Every database change, in order. Never change the hosted database by hand |
| `supabase/tests/database/` | pgTAP tests for tables, policies and functions |
| `__tests__/` | Jest unit tests, mirroring `src/` |
| `docs/project/` | What Metz is, how it's built, where it stands, why things were decided |
| `docs/legal/` | Privacy policy, terms and the other legal documents, plus the data inventory |
| `.claude/` | Skills, agents and hooks for Claude sessions working on this project |

More: tools and releases in [`../engineering.md`](../engineering.md), technology choices in
[tech-stack.md](tech-stack.md).
