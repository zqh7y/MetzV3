@AGENTS.md

# Metz V3: project rules

Metz turns one sentence into one link with everything about a meeting, for people meeting in real life.
It will ship on Google Play. People meeting in person, through links anyone can forward, makes safety,
privacy and security part of every feature, not a later pass.
These rules apply to every change.

## Start here

@docs/project/overview.md
@docs/project/status.md

When needed: `docs/project/plan-v1.md` (the first-version plan: what is built, in which order, and its
safety review), `docs/project/architecture.md` (how it fits together), `docs/project/tech-stack.md` (every
technology and package, and why), `docs/project/decisions.md` (what was decided, by whom, why),
`docs/legal/README.md` (the legal drafts), `docs/google-play-launch.md`, `docs/engineering.md`.

## Working with the owner

- Don't build features until the owner asks. Build only what the owner approved in
  `docs/project/plan-v1.md`, one phase at a time, and only when the owner says go.
- **Ask, never guess**: missing personal details (names, emails, addresses) and decisions that are the
  owner's (features, ages, countries, who can see what) are asked with a clear question and options.
- When a technology is added or changed, tell the owner in the reply, in a few plain words: what it is,
  why it was chosen, and what else was considered. Add it to `docs/project/tech-stack.md`.
- Plain language in replies and docs; explain any legal or technical term the first time.

## Keep the docs true

In the same change as the code: `docs/project/status.md` (what changed, what's next, what's unverified),
a row in `docs/project/decisions.md` for every decision, `docs/project/tech-stack.md` for every package,
and `docs/legal/data-inventory.json` for every package the app ships (`dependencies`). Tests fail if one is missing.

## Claude tools in this repository

- **Hook** `.claude/hooks/guard-git.mjs`: blocks `--no-verify`, changing `core.hooksPath`, and
  `Co-Authored-By`/`Claude-Session` lines; asks before a force push or deleting a branch.
- **Skills** (`.claude/skills/`): `done-check` before calling anything done; `db-change` for any database
  change; `privacy-sync` when data, permissions, packages or processors change; `feature-safety` before
  building a feature where people find, contact or meet each other; `ship` to commit and push (only when asked).
- **Agents** (`.claude/agents/`): `security-reviewer` and `privacy-reviewer` for independent reviews,
  `test-skeptic` to prove new tests catch bugs.

## Definition of done

A change is not done until all of these pass, and the result is reported honestly (failures included):

1. `npm run typecheck`, `npx expo lint`, `npx expo-doctor`
2. `npm test`, and database tests for every table, policy and function touched:
   `npx supabase start && npx supabase test db` (needs Docker), or `scripts/test-db-local.sh`
   against a local Postgres with pgTAP where Docker isn't available
3. `npx supabase db lint --schema public --fail-on error` and `npx supabase issues --type security --fail-on warning`
   locally, and no new warnings from `npx supabase issues --type security --remote` on the hosted project
4. A second review of the diff before it is called done: re-read it against the security rules below, and for
   anything touching auth, RLS, database functions, storage or personal data, get an independent review
   (a separate reviewer that sees the code, not the conclusion: the `security-reviewer` agent)
5. The web preview still loads, when the change affects what the user sees

Every new test must be seen failing once (break the thing it protects, run it, put it back).
GitHub Actions (`.github/workflows/checks.yml`) runs the same checks, the security advisor and a
secret scan of the whole history on every push to `main` and every pull request.

Never claim "no bugs" or "fully secure". Say what was checked and what was not.

## Git

- The default branch is `main`. Commits are authored and committed by the owner alone
  (`zzqxck <113249259+zqh7y@users.noreply.github.com>`, the GitHub no-reply address, which keeps the
  owner's real email private), with no `Co-Authored-By` or session lines.
- Never bypass the git hooks (`--no-verify`). Tooling, environments and releases: `docs/engineering.md`.

## Security rules

**Database (Supabase / Postgres): deny by default**
- `supabase/migrations/20261217120000_secure_defaults.sql` makes new tables, sequences and functions grant
  nothing by default. Grant what each role needs explicitly, in the same migration as its RLS policies.
  `supabase/tests/database/00_secure_defaults.test.sql` checks this for the whole schema.
- Every table has row level security enabled and explicit policies for each role and operation it needs.
  No policy means no access. Never use `using (true)` for writes.
- Grants are explicit. Do not rely on Supabase's default grants to `anon` and `authenticated`.
- The client is never trusted. Anything that must not be faked (attendee counts, meeting status, show-up
  record, trust tier, moderation state, roles) is written only by database functions or triggers, never
  by a client `update`. Columns like these are not updatable by `authenticated`.
- `security definer` functions always `set search_path = ''`, use fully qualified names, check
  `auth.uid()` themselves, and are `revoke`d from `public`/`anon` unless they must be public.
- Functions that migrations create (as `postgres`, in any schema) grant EXECUTE to nobody by default. Grant it
  explicitly to the roles that need it, including helper functions that RLS policies call.
- Validate in the database too: `not null`, `check` constraints for lengths, ranges and enums, foreign keys
  with deliberate `on delete` behaviour. Client validation is for the user's convenience only.
- Every schema change is a migration in `supabase/migrations/`. Never change the hosted database by hand.

**Keys and secrets**
- The app only ever holds the Supabase URL and the publishable key (`EXPO_PUBLIC_*`). Never a secret key,
  `service_role` key, database password or third-party secret: those live in Edge Function secrets.
- Never commit `.env.local` or any secret. CI scans for secrets (gitleaks).
- The build stops (`app.config.ts`) unless `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is exactly a publishable key,
  or if a secret key appears anywhere in another `EXPO_PUBLIC_*` variable. The app checks the key again at start
  (`src/lib/supabase-key.ts`). Both use the same rules; `__tests__/app-config-test.ts` fails if they differ.

**Auth and sessions**
- Email confirmation on. Passwords of 6 characters or more, with a letter and a digit (the owner's choice of
  18 December, shorter than most guidance's 8: see `docs/project/decisions.md`). Rate limits on.
- The session is stored encrypted on the device: `src/lib/auth-storage.ts` (AES-256-GCM, key in the
  Keychain/Keystore). Never read or write the session any other way.
- Re-authenticate before sensitive actions (change email or password, delete account).
- A missing session at app start can be temporary (the Keychain/Keystore not ready yet). Screens follow
  `onAuthStateChange` and `getSession()` instead of treating the first empty session as signed out for good.
- The app uses no biometrics, so `app.json` blocks Android's biometric permissions and sets no Face ID text.
  A feature that needs them must undo both and update the Play declarations. `app.json` also blocks storage
  and "draw over other apps"; the inventory lists the permissions the build asks for.

**Location and personal data**
- Collect the minimum. Store where a meeting is, never a history of where a person is.
- Prefer approximate location for finding nearby meetings; ask for precise location only if a feature truly needs it,
  in the foreground, after an in-app explanation.
- Private meetings: unguessable ids and RLS, never just hidden in the UI.
- No personal data in logs, crash reports, analytics or push notification text.
- No ads or analytics SDK without updating the privacy policy and the Play Data safety answers first.

**User-generated content and safety**
- Users accept the terms before they can post anything.
- Every user and every piece of content can be reported and blocked from inside the app.
- Reports go to a moderation queue that a person acts on. Blocked users can't see or contact each other.
- Child sexual abuse and exploitation is prohibited in the terms and community guidelines, and the
  in-app report flow covers it.
- Enforce the minimum age for an account (16) at sign-up, in the database too. Guests have no account and
  no checked age: every feature must stay safe if a guest is a child.

**Dependencies**
- Add packages with `npx expo install`. Keep the lockfile committed. Prefer Expo and Supabase packages
  over unknown third-party ones. `npm audit` runs in CI.

## Legal and Google Play

`docs/google-play-launch.md` lists what Google Play and the law require, and what is done.
The legal drafts are in `docs/legal/`, and `docs/legal/data-inventory.json` is their source of truth.
Whenever a feature changes what data the app collects, who can see it, how long it is kept, or what
permissions or packages it uses, follow the `privacy-sync` skill: the privacy policy, the terms and the
Data safety answers must always match what the app really does. `__tests__/docs/legal-test.ts` checks it;
`npm run release:check` lists what still blocks a release.
Legal pages are drafts until a lawyer has reviewed them; say so, never present them as legal advice.
