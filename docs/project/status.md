# Where Metz stands

**Last updated: 2026-12-18.** Update this page at the end of every piece of work: what changed, what's
next, what's still unverified.

## In one line

The foundation is built and checked, and the V3 concept is in: one sentence in, one link out
([overview.md](overview.md)). Phase 1 of the first-version plan ([plan-v1.md](plan-v1.md)) is done: the
legal drafts describe V3. Phase 2 (accounts) is in progress: the database part, the app's account
logic and Google sign-in's logic are built and tested on the local Supabase (Google sign-in against a
stand-in for Google, never real Google). **The account screens are rebuilt** in the style the owner
asked for on 18 December (modelled on his screenshots of TikTok's sign-up, smaller and squarer, Inter
font, one main colour), reviewed, and committed and pushed with Google sign-in. **The main screen is
built** (18 December), in the look the owner picked last, "A Soft and rounded", after he found "C
Editorial" "raw" rather than modern: a soft lavender-grey page with white cards, today's date, the
initial in a round pink-orange button that opens the account, "Good evening," and the name big and
bold, a white card with a photo, "Plan a meetup in one sentence." and "Start writing →", "Your plans"
(empty for now); "New meeting" opens its own screen in the same look, which doesn't make meetings yet
(phase 3). Only these two screens have this look; the others stay as they were. No users, not on Google Play.

## Done

- **App skeleton**: Expo SDK 58, TypeScript (strict), Expo Router.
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
  in two steps (the email confirmed by a 6-digit code, then the password; then `create_my_account`
  checks 16+, the terms version and the display name, and never stores the date of birth; an
  under-16's sign-up is deleted at once, and the copy of what they did in the sign-in records within
  10 minutes); renaming, creating and deleting only from a session that still exists; deleting only
  within 5 minutes of a password sign-in; unfinished sign-ups, and the login service's audit log rows
  about deleted people, deleted or cleared of the email nightly by pg_cron. Code-only emails, and
  emails when the password is set or the email changes; every code email says never to share the
  code. 124 database tests. How it works:
  [plan-v1.md, Phase 2](plan-v1.md#phase-2-accounts).
- **The app's account logic** (`src/features/account/`): the sign-up rules (the same as the
  database's, and tests check every Unicode character against both), the calls to Supabase (a code
  before any password, so nobody can sign up someone else's email first and keep it; after a code,
  the app signs in with the new password and ends the code's session, so the phone keeps only password
  sessions), and a watcher that follows the session and the account (a code session alone never counts
  as signed in). 172 tests in `__tests__/features/account/`. Every flow (sign-up, an existing account signing up again, reset, rename,
  log out everywhere, delete) tried against the local Supabase Auth server.
- **The account screens, rebuilt** (18 December, after the owner removed the first ones):
  - **Flow**: sign up is the first screen (email, or "Continue with Google" on Android; "Already have
    an account? Log in" in a grey band at the bottom), then birthday (under 16 stops here with "Not
    yet", remembered on the phone, before anything is sent), password, name and the terms checkbox,
    then the emailed 6-digit code, and the account is made. Log in with "Forgot password?" (email,
    code, new password). "Finish signing up" for a confirmed email with no account yet (also after
    Google). The account screen: the email under the title, rename, the legal pages as one grey
    list, log out, delete (asks for the password, or Google for an account made with Google). What the steps were told (password, name, date of
    birth, the ticked terms) waits in memory and counts only straight after that sign-up's code:
    logging in, Google, a session ending any way, a password reset or leaving the code step forget
    it, the first screen forgets the later steps' answers each time it shows, and a password is never
    filled in again; "Finish signing up" uses them only for the same email, and makes the account only
    while the session is still that email's (someone else signing in forgets them); a password reset's code is forgotten when its last step
    closes or the first screen or log-in shows; after "Not yet" every step
    goes back to the start. Routes: `src/app/(auth)/` (signed out), `src/app/finish-sign-up.tsx`,
    `src/app/(app)/account.tsx`, `src/app/legal/[doc].tsx`; Expo Router's protected groups in
    `src/app/_layout.tsx` decide which exist at each step.
  - **Style** (decisions of 18 December): white page, lavender-grey `#E5E5F3` fields and rows, and
    the main colour from the owner's screenshot: pink `#FD5A81` running into orange `#FF8C3D` on the
    main button and the big card (React Native's own gradient), plain pink for the ticked box, a
    deeper pink computed by the theme for the focus border and the caret (to show on grey) and for
    links (to read at 4.5 to 1); white words on the pink-orange read at only 2.3 to 3 to 1, his
    choice (it replaced violet `#6D3BF5`); corners of 8; controls 44 high; Inter font (Hebrew in the phone's own font, the owner's choice), and every screen's
    title big in Bricolage Grotesque (18 December; the main screen and New meeting keep theirs);
    each screen only its title, fields and actions. Shared pieces in `src/ui/` (Screen, Button,
    RowButton, LinkList, Field, EmailField with domain chips, DateField, CodeField, Checkbox, Message,
    Band, OrDivider, Loading, Text) and every value in `src/ui/theme.ts`; screens never write a colour or
    size of their own.
  - **Checked**: every flow walked in a browser (Playwright, 390x844) against the local Supabase,
    codes read from its test mailbox: sign-up to the account screen, a wrong password, reset with a
    weak password and a wrong code, the under-16 stop. Unit tests for the theme (every text at 4.5 to
    1 or more, marks at 3 to 1), the colour maths, the email endings, the code digits, the resend
    countdown (matched to Supabase's one email a minute), the sign-up draft's rules, each seen
    failing once. A separate checker compared every screen with the agreed checklist (all
    differences fixed or agreed). **Not checked on a
    real phone or emulator**: only the web build has run.
  - **Development-only switches** (a browser on the dev server, never a release build or a phone):
    `?accent=` another candidate colour, `?google=1` shows the Google row the web never has.
- **The main screen** (18 December, its contents and look chosen by the owner, four times: first in
  words, then from screenshots after he found the first version "very boring", then "C Editorial"
  after he found the second, "B Stickers", "like a child app", then "A Soft and rounded" after he
  found "C Editorial" "doednt look modern it looks raw" (his words)):
  - **Main screen** (`src/app/(app)/index.tsx`, the signed-in group's first screen, the address
    "/"), in the owner's pick "A Soft and rounded" (of three: A Soft and rounded, B Dark and bold,
    C Glass and gradient), on a soft lavender-grey page (`#F4F3F8`): at the top today's date
    ("Friday, 18 December") and the person's initial in a round pink-orange button with a soft
    pink glow (opens the account screen, which has a back arrow); "Good morning", "Good afternoon"
    or "Good evening" by the phone's clock, and the name on the next line, both big and bold in
    Inter; a white card with a soft shadow holding the photo (friends seen from behind, looking at
    the sea, rounded corners), "Plan a meetup in one sentence.", a short line, and a taller
    pink-orange "Start writing →" (opens New meeting); "Your plans", and a white "No meetings yet"
    card with a pink calendar on a light pink square. Meetings will have no photos (his choice):
    text and dates only. With no connection it shows the same "No connection" view as the account
    screen (one shared piece, still white).
  - **New meeting** (`src/app/(app)/new-meeting.tsx`), in the same look: a round white Back, "New
    meeting" as big as the greeting, "Say it in one sentence. We fill in the rest, and you check it
    before posting.", the sentence in a big white card with an example in it ("Dinner with friends at
    Sokolov 80, Holon, at 19:30. Bring 50 shekels.") and a hint under it, and a taller "Create
    meeting", which only says "Coming soon.": nothing typed is saved or sent, and it's forgotten when
    the screen closes. The new line and the example are the mockup's words, kept by the owner ("Keep
    them"). Phase 3 makes it work.
  - **Shared pieces** in `src/ui/`: InitialButton (the round initial), ActionCard (the white card
    with the photo, the title, a line and the main button), EmptyState (a white card with the drawn
    calendar), Greeting, SectionTitle, `greeting.ts` (what the clock says), Screen's `soft` option
    (the soft page and a round Back), Button's `size="large"` (52 high) and `arrow`, Field's
    `card` (a white card) and `example` (an example in the box, the label still read by screen
    readers), Title's `display` (the big title); theme entries for the soft page, a light pink, the
    bigger corners (16 and 24), three soft shadows, and four text styles (the big title, the lead
    line, the sentence, a larger label). The photo in `assets/photos/friends.jpg` (from Unsplash,
    1200x675, 124 KB). Instrument Serif and its licence, the cream paper, the thin lines and the
    small capitals are gone with "C Editorial".
  - **"A Soft and rounded" checked** (18 December): every flow walked again in a browser (390x844)
    on a fresh sign-up (the main screen, the account and back, New meeting from "Start writing",
    both opened by their address, no connection on all three, "Try again", log out, New meeting's
    address signed out), and on a 320-wide screen with the text 1.6 times bigger (the initial stays
    on screen). Unit tests for the soft page's colours (every text on it at 4.5 to 1, the focus
    border against it and the calendar on its light pink at 3 to 1), the shadows (their colour
    written right, and faint) and the date's new form, each seen failing once. A separate checker,
    first shown to catch a planted difference, compared both screens with the agreed checklist
    (sixteen lines) and the drawing, in two rounds: all sixteen lines met; fixed after the first,
    the sentence card's text now 16 in from its edges, the soft page's round Back lined up with
    the content with room under it, the lead line given its own option the way the big title is,
    a test that checked nothing new now checking the focus border against the soft page, and two
    comments; after the second, a long comment line. Left as they are: the
    empty 44-high bar every screen without Back keeps at the top (the main screen starts lower than
    New meeting's Back); the sizes only one piece uses (the photo's height, the sentence card's,
    the calendar's square and its drawing) are kept in that piece's file, as before; with the text
    very large on a narrow phone, the comma after "afternoon" can drop to a line of its own (the
    word alone fills the line); on a screen wider than 448 (a tablet, a wide browser, a phone on
    its side) the round Back stays at the left while the content is centred, so they no longer
    line up (the white pages' arrow does the same, unseen). **Not checked on a phone or
    emulator.**
  - **Account deletion** is two taps from the main screen (the initial, then "Delete my account"),
    written into [account-deletion.md](../legal/account-deletion.md).
  - **Checked**: every flow in a browser (Playwright, 390x844) against the local Supabase, on a
    fresh sign-up (code read from the test mailbox): the main screen, the account and back, New
    meeting (empty, grown to three lines, "Coming soon."), both opened by their address (Back leads
    to the main screen), no connection on both (Back only on the account's) and "Try again", log
    out (back to sign up), New meeting's address signed out (sign up shows). Unit tests for the
    initial (accents, flags, emoji, scripts without capitals, German ß) and for the fonts (every text
    style names a loaded font and weight), each seen failing once. The initial's pattern compiles
    with the Hermes compiler (it rejects patterns it can't run). A separate checker, first shown to
    catch a planted difference, compared the screens with the agreed checklist: five differences
    fixed and checked again (no Back on the account's offline view, the card's screen-reader hint,
    a colour name, "Coming soon." staying after an edit, two drawing sizes), and one kept: the
    shared offline view is titled "Your account" on the main screen too (the owner's to change).
    An independent security review of the main screen (nothing above low; separate from the
    numbered reviews of the account flows below) found two low things, both
    fixed: New meeting showed its form to a session with no account when the account couldn't be
    loaded (now the offline view, like the other two screens), and a wrong comment about how "/"
    reaches sign-up (two screens now share it: Expo Router's own order of the root's route files
    decides, now written in `src/app/_layout.tsx` with what must never be added). It also checked,
    on the web preview, that nothing typed in New meeting leaves the screen, and that both fonts
    are byte for byte the published ones. **Not checked on a phone or emulator.**
- **Sign in with Google's logic** (asked for by the owner), Android only: Google's own sheet on the
  phone (from the "Continue with Google" row on the sign-up and log-in screens), the token checked by Supabase with a fresh nonce; the
  database keeps only the email, whether it is verified and the Google account's number, and drops the
  name from its copy of the sign-in records (71 database tests); Google is added to an existing account
  with the same email only for a Gmail or Google Workspace address, otherwise the sign-in is refused,
  and nothing else can be added to an account once its email is confirmed, even by a signed-in session
  (an email tells the person when a session adds one); an account made with Google can't be given a
  password; deleting it asks for Google again, and the database takes a Google sign-in as proof only
  for an account made with Google (its first sign-in method) that still has only that Google account,
  or only Google accounts with its own email that Google says is verified, the password only for one
  made with an
  email, so a sign-in method someone managed to add still couldn't delete it; log out, deletion, a failed Google sign-in and an
  under-16 refusal clear Google's copy on the phone and Metz's access at Google. Tried against the real
  login server with a stand-in for Google (also the refused and allowed links, and a stolen session
  adding its own Google). Not on the web or iOS. How it works: [plan-v1.md, Phase
  2](plan-v1.md#phase-2-accounts).
- **No network addresses in the database**: the login service saved each phone's network address and
  device type in its sessions (kept until a log out) and some addresses in its sign-in records; two
  triggers now blank them (10 database tests). A sign-in and a refresh through the real login server
  work and save neither.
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
- **Four more independent security reviews, of Google sign-in, the address triggers and the
  screens** (18 December): a ninth (two medium findings, Google's name in the sign-in records and
  Google silently added to an existing account, and four low ones), a tenth of those fixes (a serious
  hole: a stolen session could add the thief's own Google account and then delete the account; fixed
  in the database and tried against the real login server), and an eleventh of everything before
  this commit, which read the login server's own code and found that hole closed, with four low
  findings: the sign-up's answers outliving the sign-up, the under-16 stop skipped by opening a later
  step's address, deletion resting on one trigger, and the Google library's version range plus an
  unused package. All fixed (decisions of 18 December), each new test seen failing once. A twelfth,
  of those fixes, found them fixed and nothing above low: five small findings, all fixed, and the
  account deletion page, corrected. A thirteenth, of those fixes, found nothing above low: a Google
  account with no email that the backup deletion check let through, an account made with Google that
  a renamed Google email made undeletable in the app, "Finish signing up" racing a second browser
  tab, a password reset's code left in memory, and screen wiring no unit test covers. All fixed or
  written down below. A fourteenth, of those fixes, found nothing above low: a second Google account
  with the account's email that Google hadn't verified still counted, a sign-in method with no time
  could hide which came first, and four smaller ones (the finish form keeping one person's answers
  when another tab signs someone else in, the reset code's boxes kept after Back, and two written
  down below). Fixed. A fifteenth, of those fixes, found them working (tried in a browser, also two
  tabs) and nothing above low: the sign-up's answers kept when another tab signs a different person
  in, the linking check reading "verified" more loosely than the deletion check, and a guard the
  typecheck could lose. Fixed, and a sixteenth, of those, found them working and nothing above low
  (the account provider's wiring of the rule is now checked by the typecheck). Decisions of 18
  December; each new test seen failing once.
- **Release check**: `npm run release:check` lists everything that blocks a release, including every
  protection the legal documents promise (the inventory's `protections`) until it is built.
- **Android permissions trimmed**: storage and "draw over other apps" blocked; the generated manifest asks
  only for internet and vibration. A test checks on every push that the permissions Expo generates still
  match the data inventory.
- **Proprietary licence**: [`LICENSE`](../../LICENSE).
- **Claude tooling** in `.claude/`: a hook that blocks skipping git hooks or adding co-author lines, and
  skills and agents for the checks every change needs (see [`CLAUDE.md`](../../CLAUDE.md)).

## In progress

- Nothing. **Next is the owner's call**: phase 3 (a meeting from one sentence) needs his go and an
  Anthropic key, in Supabase's Edge Function secrets, never in the app.

## Waiting on the owner

1. **Google sign-in setup**, before it can work in a build: a Google Cloud project, the OAuth consent
   screen, a web client ID (put in `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` and in the hosted Supabase's
   Google provider) and Android client IDs with the SHA-1 of the debug and Play signing keys. Steps in
   [google-play-launch.md](../google-play-launch.md).
2. **The email service** (Brevo recommended), set up with the domain before real sign-ups. Then copy
   the Auth settings of `supabase/config.jsonc` to the hosted project (see below).
3. **A captcha** before real sign-ups: hCaptcha or Cloudflare Turnstile, the two Supabase Auth supports.
   Both are companies that would see sign-up visitors' devices and network addresses, so the privacy
   policy and the Data safety answers change with it.
4. **How long to keep the copy of sign-in records in our database** (the login service's audit log:
   when each person signed up, logged in or changed their password, with their email). Today: until the
   night after the account is deleted, so the log grows as long as people use the app (two rows an hour
   of use). A daily job could delete the older ones: 30 days is a common choice, and the privacy policy
   would say so. (`[[SIGN_IN_RECORD_RETENTION]]` is something else: how long Supabase's own logs keep
   them, which depends on the plan.)
5. **Decisions for later phases** (the AI model, the map service, the Supabase region, the app's
   category on Google Play): listed in [decisions.md](decisions.md).
6. **The domain**, needed for the meeting links (phase 4), after the trademark search.
7. **The Android package name**, before the first build.
8. **GitHub security settings**: private vulnerability reporting, Dependabot alerts and security updates
   (Settings, then Security).
9. **A lawyer's review** of the legal documents before launch.
10. **Business steps** in [`docs/legal/business-checklist.md`](../legal/business-checklist.md): trademark
    search for "Metz", accountant, domain and professional email, two-factor sign-in on every account.

## Next

1. Phase 3 (create a meeting from one sentence), then the rest, phase by phase, as
   [plan-v1.md](plan-v1.md) lists. Phase 3's server function and the database must refuse a
   session with no account (no age check, no terms), with tests: the signed-in screens also open
   for one when the account can't be loaded (the main screen's security review). New meeting must never
   fill its text from the address, so a forwarded link can't write a meeting.
2. Phase 6 (moderation) decides what "block" means in Metz, where nobody can message anybody.

## Never verified, so never claim it works

- The hosted Supabase project's login settings. `supabase/config.jsonc` sets them only for the local
  stack; the hosted project needs the same set by hand (Authentication settings), and the safety review
  in plan-v1.md relies on every one:
  - confirm email on, and **confirm phone on** (without it, sign-up answers "User already registered");
  - passwords of 6 characters or more, with letters and digits (the owner's choice of 18 December);
    secure password change and require the current
    password on; secure email change (both addresses confirm) on;
  - 6-digit email codes valid 5 minutes (300 seconds; the owner's choice of 18 December); one email
    per address per minute;
  - rate limits per IP address: 30 sign-ups and sign-ins, and 30 code checks, per 5 minutes; the email
    limit raised from 2 an hour once the email service is connected, with an alert on emails sent.
    **The local Auth server doesn't apply the per-address limits, so they were never seen working**:
    on the hosted project, send 31 code checks from one computer, each claiming a different address
    (`X-Forwarded-For`), and the 31st must be refused; then, if the hosted project accepts IPv6, 31
    checks from different IPv6 addresses of one /64 range, and the 31st must be refused too (if it
    isn't, codes can be guessed in minutes: see "Known issues");
  - that someone who signs up another person's email first never gets in: the protection relies on
    how this version of the login server (GoTrue v2.199) handles a code sign-in. Try the same orders as
    plan-v1.md's safety review against the hosted project before launch, and after Supabase updates
    its login server;
  - anonymous sign-ins off, manual linking off, multi-factor sign-in (app codes, phone, WebAuthn) and
    passkeys off (the login service writes network addresses into a table of its own for them, which
    no trigger blanks, and hosted projects turn app codes on by default), the captcha once chosen;
  - the email templates in `supabase/templates/` (sign-up, password reset, sign-in code, email change)
    and the three notices (password set, email changed, a sign-in method added);
  - whether the hosted Auth writes its audit log to the database (the deletion code handles both);
  - that the clean-up jobs work there: they delete and change rows in Supabase Auth's own tables,
    which worked locally. After the first deploy, sign up a test account under 16 and one that is
    deleted, then check `cron.job_run_details` and that no row of the audit log keeps their email;
  - the email Supabase sends for "confirm it's you" (reauthentication), which Metz now sets too;
- **Sign in with Google with real Google**, and on a real phone: the button, Google's sheet, the
  nonce Google puts in its token, the "hd" a Workspace token carries (the linking rule relies on it),
  and Google forgetting Metz's access at log out. Only tried against the real login server with a
  stand-in issuer, and the app logic with fakes. No Android build has run
  the Google library (its tested versions stop at React Native 0.87; Metz uses 0.88).
- **The hosted project accepts triggers on its login tables** (`auth.identities`, `auth.users`,
  `auth.audit_log_entries`, `auth.sessions`), which keep Google's name and picture and network
  addresses out: they worked on the local stack. After the first deploy, sign in with Google once and
  check that `identity_data` and `raw_user_meta_data` hold only the kept keys, that no audit log row
  has `actor_name` or an `ip_address`, and that `auth.sessions` has no `ip` or `user_agent`. Check
  again after Supabase updates its login server: the triggers rely on how v2.199 writes these tables
  (also the refusal of a first password, and of a Google link). First of all, check that all seven
  are there: `select tgrelid::regclass, tgname from pg_trigger where not tgisinternal and tgrelid in
  ('auth.identities'::regclass, 'auth.users'::regclass, 'auth.audit_log_entries'::regclass,
  'auth.sessions'::regclass)` (`supabase/tests/database/` names them). Deleting an account doesn't
  rest on them alone (it takes only the proof matching how the account was made), but the rest does.
- **Supabase's custom sign-in providers are on by default** in this version of the login server: the
  local stack has none, and the hosted project must have none either (Authentication, Sign In /
  Providers).
- Sign-ups by bots: no captcha yet.
- Sign-up emails through a real email service (only Supabase's local test mailbox so far).
- The pink-orange gradient on a phone: React Native 0.88 draws `backgroundImage` with the new
  architecture; only the web build has run it. Where it can't draw, the plain pink shows instead.
- The main screen and New meeting on a phone: only the web build has run. In particular the soft
  shadows and the round initial's pink glow (React Native 0.88 draws `boxShadow` with the new
  architecture; on the web it is CSS), the gradient inside the round initial, the date written by
  Hermes's own date formatting (`toLocaleDateString`, only run in Node and the browser), the photo's
  sharpness on the sharpest screens, the sentence card growing past its height by itself with a
  long sentence (React Native's own behaviour, not seen here), and the initial's pattern running on
  Hermes (only compiled). On the web, the sentence box grows only where the browser has CSS
  `field-sizing` (Chrome, Edge, Safari): in Firefox it stays one row and scrolls.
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

- **Shorter codes and passwords, by the owner's choice** (18 December): email codes have 6 digits and
  work for 5 minutes (they were 8 digits for 10 minutes), and passwords need only 6 characters (they
  needed 10). Supabase Auth never locks a code after wrong guesses, only slows each internet address
  (30 checks per 5 minutes), so a password-reset code is about 100 times easier to guess than before:
  someone with about a thousand internet addresses could expect to guess one for a chosen account in a
  few hours (with 8 digits, about two weeks), while the person gets a reset email for every new code.
  That assumes the attacker is short of addresses: Supabase Auth counts every IPv6 address on its own,
  so if the hosted project lets IPv6 through, one rented server (which usually has a whole /64 range)
  could guess as fast as it can send: about 15 to 20 minutes at 1,000 checks a second (28 hours with 8
  digits). A guessed sign-up code also allows a takeover in advance: someone signs up a Gmail address
  with no Metz account yet, guesses its code and sets a password; when the real owner later taps
  "Continue with Google", Google is joined to that account and the first person keeps the password.
  **Left open by the owner's choice** (18 December); refusing to join Google to an account that has a
  password would close it.
  Short common passwords ("abc123") are now allowed, and they are the first ones attackers try. Ways
  to win it back if needed: 8 digits again, a check against leaked passwords (a paid Supabase
  feature), or a limit per account (Supabase Auth has none).
- **White words on the main colour are hard to read**: the owner's pink-orange (18 December) gives
  white words 2.3 to 3 to 1, below the 4.5 to 1 the rest of the app keeps (WCAG AA). People with low
  vision, or in bright sun, may struggle with the main buttons. His choice, made knowing it; the
  theme test holds it at his colours. Deeper versions that read at 4.5 were shown to him (rose
  `#E11D48` to burnt orange `#C2410C`), and dark words on his colours. Two things follow from it: a
  main button that can't be pressed yet (faded, as before) reads at only 1.4 to 1.6 to 1 (the
  standard exempts it, but it is fainter than with violet), and the links, a deeper pink so they
  read at 4.5 on the greys (`#A23A53`), sit close to the red of problems (`#C01C37`).
- "Continue with Google" keeps Google's own grey `#F2F2F2` (its branding guidelines fix the fill),
  lighter and more neutral than Metz's lavender rows, and a darker grey of its own while pressed.
- On the web only (a preview today): "Finish signing up" checks the session's email right before
  making the account, but the request reads the session again, so another tab signing someone else in
  within those milliseconds could still get the account made with the first person's answers.
  Before a real web version: send the expected user to `create_my_account` and check it there.
- Deleting an account made with Google that has two or more Google accounts: the database checks
  each one's email and that Google verified it, but can't check again that Google runs the address
  (the linking check does at sign-in; the "hd" it uses isn't kept). This matters only if the
  triggers that stop a stolen session adding a sign-in method stopped running.
- Which screen forgets what, and when (the sign-up's answers, a reset's code), is checked only by
  browser walkthroughs run by hand (Playwright against the local Supabase); the unit tests cover the
  rules those screens call, not the screens. Render tests need a testing library (React Native
  Testing Library is the usual one): to add before the screens grow.
- The app icon, splash screen and favicon are the Expo template's (Expo's logo). Replace them before any
  build anyone else sees.
- Some packages came with the Expo template and nothing uses them yet (marked in
  [tech-stack.md](tech-stack.md)), and Reanimated is unused since the screens were
  rebuilt without 3D or motion. Remove the ones still unused before launch.
- The "Continue with Google" button uses the system font (Inter) where Google's guidelines ask for
  Google Sans, which other apps may not bundle; check the guidelines again before release.
- Node 22's support ends in April 2027: move the tools to Node 24 before then.
- `npm audit` reports 22 moderate issues, none high or critical. All trace back to `glob` and `minimatch`,
  file-matching libraries used by Jest and Expo's build tools, not bundled into the app. Re-run
  `npm audit` after each Expo or Jest update.
- The app needs an in-app screen listing open-source licences (MIT, Apache, and the SIL Open Font
  License of Inter and Bricolage Grotesque require it) before launch. The main screen's photo is under
  the Unsplash License, which asks for no credit; crediting its photographer there would be polite.
- The main screen's photo (`assets/photos/friends.jpg`) was taken from Unsplash's free library by
  its image address (`images.unsplash.com/photo-1529156069898-49953e39b3ac`); its page on Unsplash,
  and so its photographer and licence, were not opened. Unsplash's paid photos are served from
  another address, so it should be a free one: open its page and confirm before release.
- Nothing alerts when a clean-up job fails (unfinished sign-ups, sign-in records): a failed run is only
  a row in `cron.job_run_details`. Add an alert before launch (in the incident plan's to-do list).
- A registered "METZ" trademark for consumer electronics (class 9) appeared in search results, not
  verified. Search before investing in the name.
