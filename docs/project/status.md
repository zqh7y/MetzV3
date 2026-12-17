# Where Metz stands

**Last updated: 2026-12-17.** Update this page at the end of every piece of work: what changed, what's
next, what's still unverified.

## In one line

The foundation is built and checked, and the V3 concept is in: one sentence in, one link out
([overview.md](overview.md)). The first-version plan ([plan-v1.md](plan-v1.md)) waits for the owner's
approval. No features, no app tables, no users, not on Google Play.

## Done

- **App skeleton**: Expo SDK 58, TypeScript (strict), Expo Router, one placeholder screen.
- **Login session encrypted on the phone**: AES-256-GCM, key in the Keychain or Keystore. 24 unit tests,
  and an independent reviewer model-checked the design (73,854 cases, no wrong value, no lost session).
- **Database deny by default**: nothing is reachable until a migration grants it with its row level
  security. Checked by pgTAP tests.
- **Secret keys can't ship**: the build stops and the app refuses to start with anything but the
  publishable key. Two independent security reviews, their findings fixed.
- **Checks on every push**: types, lint, formatting, unit tests, Expo doctor, web build, dependency
  audit, database tests, database lint and security advisor, secret scan of the whole history.
- **Tooling**: git hooks, Dependabot, dev container, EAS build profiles, issue and pull request templates.
- **Repository**: private, `main` only, every commit by the owner.
- **Project docs** for new sessions: this folder.
- **The V3 concept** written up in [overview.md](overview.md), the owner's decisions in
  [decisions.md](decisions.md), and the first-version plan with its safety review in [plan-v1.md](plan-v1.md).
- **Legal drafts** in [`docs/legal/`](../legal/README.md), written for 13+ with teen protections: privacy
  policy, terms, community guidelines, child safety standards, account deletion, Data safety answers,
  database definitions, risk assessment, incident plan, processors, business checklist. A data inventory
  is the source of truth; `__tests__/docs/legal-test.ts` fails when the documents, `app.json` or
  `package.json` drift from it. Not reviewed by a lawyer.
- **Release check**: `npm run release:check` lists everything that blocks a release.
- **Android permissions trimmed**: storage and "draw over other apps" blocked; the generated manifest asks
  only for internet and vibration. A test checks on every push that the permissions Expo generates still
  match the data inventory.
- **Proprietary licence**: [`LICENSE`](../../LICENSE).
- **Claude tooling** in `.claude/`: a hook that blocks skipping git hooks or adding co-author lines, and
  skills and agents for the checks every change needs (see [`CLAUDE.md`](../../CLAUDE.md)).

## In progress

- Nothing. Waiting for the owner's approval of [plan-v1.md](plan-v1.md).

## Out of date until phase 1

- **The legal drafts in [`docs/legal/`](../legal/README.md) still describe V2's idea** (finding meetings
  nearby, 13+, teens kept apart, no private homes, 90-day deletion). Phase 1 of the plan rewrites them
  for the V3 concept, before any feature is built.

## Waiting on the owner

1. **Approving [plan-v1.md](plan-v1.md)**, and its defaults.
2. **Decisions for later phases** (the AI model, the map service, the email service, the Supabase
   region): listed in [decisions.md](decisions.md).
3. **The domain**, needed for the meeting links (phase 4), after the trademark search.
4. **The Android package name**, before the first build.
5. **GitHub security settings**: private vulnerability reporting, Dependabot alerts and security updates
   (Settings, then Security).
6. **A lawyer's review** of the legal documents before launch.
7. **Business steps** in [`docs/legal/business-checklist.md`](../legal/business-checklist.md): trademark
   search for "Metz", accountant, domain and professional email, two-factor sign-in on every account.

## Next, once the plan is approved

1. Phase 1: rewrite the legal drafts and the data inventory for the V3 concept (`privacy-sync` skill).
2. Phase 2: accounts (sign up with email confirmation and the 16+ check, log in, delete the account).
3. The rest, phase by phase, as [plan-v1.md](plan-v1.md) lists.

## Never verified, so never claim it works

- The session encryption on a real phone. Tested in Jest with fakes, and Expo's native code was read,
  but no Android or iOS build has run it.
- No EAS build has been made yet.
- The dev container's Docker-in-Docker feature (couldn't be tested here).
- The Android manifest merged from every library in a real build. Only the manifest `npx expo prebuild`
  generates was checked; libraries can add permissions at build time. Check the built app's permissions
  before submitting.
- The database test template (`.claude/skills/db-change/test-template.sql`) on the real Supabase stack. It
  was run only against a local Postgres, with pgTAP installed after the migrations as on the real stack.
- The Claude hook in `.claude/settings.json` running live: it was tested by piping input to it, and loads
  only in sessions opened in this repository.

## Known issues to fix

- The app icon, splash screen and favicon are the Expo template's (Expo's logo). Replace them before any
  build anyone else sees.
- Some packages came with the Expo template and nothing uses them yet (marked in
  [tech-stack.md](tech-stack.md)). Remove the ones still unused before launch.
- Node 22's support ends in April 2027: move the tools to Node 24 before then.
- `npm audit` reports 22 moderate issues, none high or critical. All trace back to `glob` and `minimatch`,
  file-matching libraries used by Jest and Expo's build tools, not bundled into the app. Re-run
  `npm audit` after each Expo or Jest update.
- The app needs an in-app screen listing open-source licences (MIT and Apache require it) before launch.
- A registered "METZ" trademark for consumer electronics (class 9) appeared in search results, not
  verified. Search before investing in the name.
