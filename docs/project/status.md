# Where Metz stands

**Last updated: 2026-12-17.** Update this page at the end of every piece of work: what changed, what's
next, what's still unverified.

## In one line

The foundation is built and checked, and the V3 concept is in: one sentence in, one link out
([overview.md](overview.md)). Phase 1 of the first-version plan ([plan-v1.md](plan-v1.md)) is done: the
legal drafts describe V3. Phase 2 (accounts) is in progress: the database part and the app's account
logic are built and tested on the local Supabase; the screens are next. No users, not on Google Play.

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
- **Legal drafts for V3** in [`docs/legal/`](../legal/README.md) (phase 1): organisers 16+, guests without
  accounts, link-only meetings, the AI, notifications, the map, the 1-day and 30-day rules, worldwide.
  Privacy policy, terms, community guidelines, child safety standards, account deletion, Data safety
  answers, database definitions, risk assessment, incident plan, processors, business checklist, and the
  Google Play checklist. A data inventory is the source of truth; `__tests__/docs/legal-test.ts` fails
  when the documents, `app.json` or `package.json` drift from it. The services not chosen yet (map, web
  host, email) are placeholders. Not reviewed by a lawyer.
- **Accounts in the database** (phase 2, part 1): the `accounts` table with row level security; sign-up
  in two steps (the email confirmed by an 8-digit code, then the password; then `create_my_account`
  checks 16+, the terms version and the display name, and never stores the date of birth; an
  under-16's sign-up is deleted at once, and the copy of what they did in the sign-in records within
  10 minutes); renaming, creating and deleting only from a session that still exists; deleting only
  within 5 minutes of a password sign-in; unfinished sign-ups, and the login service's audit log rows
  about deleted people, deleted or cleared of the email nightly by pg_cron. Code-only emails, and
  emails when the password is set or the email changes; every code email says never to share the
  code. 121 database tests. How it works:
  [plan-v1.md, Phase 2](plan-v1.md#phase-2-accounts).
- **The app's account logic** (`src/features/account/`): the sign-up rules (the same as the
  database's, and tests check every Unicode character against both), the calls to Supabase (a code
  before any password, so nobody can sign up someone else's email first and keep it; after a code,
  the app signs in with the new password and ends the code's session, so the phone keeps only password
  sessions), and a watcher that follows the session and the account (a code session alone never counts
  as signed in). 90 tests. Every flow (sign-up, an existing account signing up again, reset, rename,
  log out everywhere, delete) tried against the local Supabase Auth server.
- **Eight independent reviews of phase 2's first part**: a security review (one serious finding, a
  possible account takeover, and four medium ones), a test review that broke the code 97 ways and
  checked the tests catch it (26 more tests added), a second security review of the fixes (the
  takeover still possible by winning a race, a stolen code session able to delete the account, and
  smaller ones), and a third that tried every earlier finding again as an attacker and found them
  fixed, with six small ones left (an under-16's sign-in records kept until the night after, the
  nightly job deleting the record of what the secret key did, emails that didn't warn against sharing
  the code, and three claims in the docs), and a fourth of those fixes (deleting an under-16's records
  inside the request could time out once the log is large, so a job every 5 minutes does it; the
  record of what the secret key did now loses only the email; one more code email Supabase can send;
  doc claims), and a fifth of those fixes (the 5-minute job stripped the emails from the record of
  what the secret key did, which undid the incident plan's pause; the two jobs could block each other;
  the drafts overstated what a record made with our own tools keeps), and a sixth of those fixes (one
  fake under-16 sign-up made the 5-minute job delete every deleted person's records, so a leaked key
  could still wipe its trace within minutes; now the job deletes only the refused person's own; the
  incident plan, the email's retention and a claim about network addresses corrected), and a seventh
  of that fix (four breakages the tests missed, now caught; a leaked key can still wipe the records of
  a login with no account yet, which holds nothing in Metz: written down). All fixed, or
  recorded in the [risk assessment](../legal/risk-assessment.md) or under "Known issues" below; every
  new test was seen failing once.
- **Release check**: `npm run release:check` lists everything that blocks a release, including every
  protection the legal documents promise (the inventory's `protections`) until it is built.
- **Android permissions trimmed**: storage and "draw over other apps" blocked; the generated manifest asks
  only for internet and vibration. A test checks on every push that the permissions Expo generates still
  match the data inventory.
- **Proprietary licence**: [`LICENSE`](../../LICENSE).
- **Claude tooling** in `.claude/`: a hook that blocks skipping git hooks or adding co-author lines, and
  skills and agents for the checks every change needs (see [`CLAUDE.md`](../../CLAUDE.md)).

## In progress

- Phase 2: the account screens (sign up, the email code, log in, forgotten password, finish signing up,
  account with log out and delete), in the layout the owner agreed, and Google sign-in, which the owner
  asked for.

## Waiting on the owner

1. **The email service** (Brevo recommended), set up with the domain before real sign-ups. Then copy
   the Auth settings of `supabase/config.jsonc` to the hosted project (see below).
2. **A captcha** before real sign-ups: hCaptcha or Cloudflare Turnstile, the two Supabase Auth supports.
   Both are companies that would see sign-up visitors' devices and network addresses, so the privacy
   policy and the Data safety answers change with it.
3. **How long to keep the copy of sign-in records in our database** (the login service's audit log:
   when each person signed up, logged in or changed their password, with their email). Today: until the
   night after the account is deleted, so the log grows as long as people use the app (two rows an hour
   of use). A daily job could delete the older ones: 30 days is a common choice, and the privacy policy
   would say so. (`[[SIGN_IN_RECORD_RETENTION]]` is something else: how long Supabase's own logs keep
   them, which depends on the plan.)
4. **Decisions for later phases** (the AI model, the map service, the Supabase region, the app's
   category on Google Play): listed in [decisions.md](decisions.md).
5. **The domain**, needed for the meeting links (phase 4), after the trademark search.
6. **The Android package name**, before the first build.
7. **GitHub security settings**: private vulnerability reporting, Dependabot alerts and security updates
   (Settings, then Security).
8. **A lawyer's review** of the legal documents before launch.
9. **Business steps** in [`docs/legal/business-checklist.md`](../legal/business-checklist.md): trademark
    search for "Metz", accountant, domain and professional email, two-factor sign-in on every account.

## Next

1. Phase 2: the account screens, then the in-app deletion steps in `docs/legal/account-deletion.md`.
2. Phase 3 (create a meeting from one sentence), then the rest, phase by phase, as
   [plan-v1.md](plan-v1.md) lists.
3. Phase 6 (moderation) decides what "block" means in Metz, where nobody can message anybody.

## Never verified, so never claim it works

- The hosted Supabase project's login settings. `supabase/config.jsonc` sets them only for the local
  stack; the hosted project needs the same set by hand (Authentication settings), and the safety review
  in plan-v1.md relies on every one:
  - confirm email on, and **confirm phone on** (without it, sign-up answers "User already registered");
  - 10-character passwords with letters and digits; secure password change and require the current
    password on; secure email change (both addresses confirm) on;
  - 8-digit email codes valid 10 minutes (600 seconds); one email per address per minute;
  - rate limits per IP address: 30 sign-ups and sign-ins, and 30 code checks, per 5 minutes; the email
    limit raised from 2 an hour once the email service is connected, with an alert on emails sent.
    **The local Auth server doesn't apply the per-address limits, so they were never seen working**:
    on the hosted project, send 31 code checks from one computer, each claiming a different address
    (`X-Forwarded-For`), and the 31st must be refused;
  - that someone who signs up another person's email first never gets in: the protection relies on
    how this version of the login server (GoTrue v2.199) handles a code sign-in. Try the same orders as
    plan-v1.md's safety review against the hosted project before launch, and after Supabase updates
    its login server;
  - anonymous sign-ins off, manual linking off, multi-factor sign-in (app codes, phone, WebAuthn) and
    passkeys off (the login service writes network addresses into the database's sign-in records for
    them, and hosted projects turn app codes on by default), the captcha once chosen;
  - the email templates in `supabase/templates/` (sign-up, password reset, sign-in code, email change)
    and the two notices (password set, email changed);
  - whether the hosted Auth writes its audit log to the database (the deletion code handles both);
  - that the clean-up jobs work there: they delete and change rows in Supabase Auth's own tables,
    which worked locally. After the first deploy, sign up a test account under 16 and one that is
    deleted, then check `cron.job_run_details` and that no row of the audit log keeps their email;
  - the email Supabase sends for "confirm it's you" (reauthentication), which Metz now sets too;
- Sign-ups by bots: no captcha yet.
- Sign-up emails through a real email service (only Supabase's local test mailbox so far).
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
- Nothing alerts when a clean-up job fails (unfinished sign-ups, sign-in records): a failed run is only
  a row in `cron.job_run_details`. Add an alert before launch (in the incident plan's to-do list).
- A registered "METZ" trademark for consumer electronics (class 9) appeared in search results, not
  verified. Search before investing in the name.
