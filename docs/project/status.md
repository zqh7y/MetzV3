# Where Metz stands

**Last updated: 2026-12-19.** Update this page at the end of every piece of work: what changed, what's
next, what's still unverified.

## In one line

The foundation is built and checked, and the V3 concept is in: one sentence in, one link out
([overview.md](overview.md)). Phase 1 of the first-version plan ([plan-v1.md](plan-v1.md)) is done: the
legal drafts describe V3. Phase 2 (accounts) is in progress: the database part, the app's account
logic and Google sign-in's logic are built and tested on the local Supabase (Google sign-in against a
stand-in for Google, never real Google). **The account screens are rebuilt** in the style the owner
asked for on 18 December (modelled on his screenshots of TikTok's sign-up, smaller and squarer, Inter
font, one main colour), reviewed, and committed and pushed with Google sign-in. **The main screen is
rebuilt** (18 December) as a map screen like Airbnb's, the owner's pick: Google's map across the top
(on Android; a grey space on the web preview), a white "Hi, (name)" pill floating on it that opens
the account, and a white sheet over the map's bottom with "Your meetings" (none yet) and a square
"Create meeting". **Phase 3 (a meeting from one sentence) is built** (18 December, pushed): the meetings table, two server functions (Claude Haiku 5.5 fills in the form; Google's Geocoding
finds the address's map point), New meeting, the meeting screen and its editing, and the main screen's
sentence box, next meeting, Upcoming and Past, and pins on a pastel map (the main screen's map is gone since, the owner's ask). Tried end to end on the local
Supabase with stand-ins for Anthropic and Google: **the real AI and the real Google look-up have
never been called**, and they need the owner's two keys. No users, not on Google Play.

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
  - **Flow** (three screens since 19 December, see "In progress"): sign up is the first screen (email, or "Continue with Google" on Android; "Already have
    an account? Log in" under it), then About you (the name, the date of birth, the password and the
    terms checkbox; under 16 stops here with "Not yet", remembered on the phone, before anything is
    sent), then the emailed 6-digit code, and the account is made. Log in with "Forgot password?" (the
    email, then the code and the new password together). "Finish signing up" for a confirmed email with no account yet (also after
    Google). The account screen: the email under the title, rename, the legal pages as one grey
    list, log out, delete (asks for the password, or Google for an account made with Google). What the steps were told (password, name, date of
    birth, the ticked terms) waits in memory and counts only straight after that sign-up's code:
    logging in, Google, a session ending any way, a password reset or leaving the code step forget
    it, the first screen forgets the later steps' answers each time it shows, and a password is never
    filled in again (nor kept in the steps' memory: only in the draft once the code is sent); "Finish signing up" uses them only for the same email, and makes the account only
    while the session is still that email's (someone else signing in forgets them); a password reset's code lives only on the screen that
    takes it, with the new password, and goes when it closes; after "Not yet" every step
    goes back to the start. Routes: `src/app/(auth)/` (signed out), `src/app/finish-sign-up.tsx`,
    `src/app/(app)/account.tsx`, `src/app/legal/[doc].tsx`; Expo Router's protected groups in
    `src/app/_layout.tsx` decide which exist at each step.
  - **Style** (decisions of 18 December): white page, lavender-grey `#E5E5F3` fields and rows, and
    the main colour from the owner's screenshot: pink `#FD5A81` running into orange `#FF8C3D` on the
    main button and the big card (React Native's own gradient), plain pink for the ticked box, a
    deeper pink computed by the theme for the focus border and the caret (to show on grey) and for
    links (to read at 4.5 to 1); white words on the pink-orange read at only 2.3 to 3 to 1, his
    choice (it replaced violet `#6D3BF5`); corners of 8; controls 44 high; Inter font (Hebrew in the phone's own font, the owner's choice), and every screen's
    title big in Bricolage Grotesque (18 December; New meeting too since the look's step 2);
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
- **The main screen** (18 December; since the look's step 1 only a strip of map, and no map at all since later that day, see "In progress"; `src/app/(app)/index.tsx`, the signed-in group's first screen,
  the address "/"), a map screen like Airbnb's, the owner's pick after a drawing of his and a loud
  version he turned down ([decisions.md](decisions.md)):
  - **The map** (gone since 18 December, the owner's ask; its files `MeetingsMap.tsx` and
    `MeetingsMap.android.tsx` are deleted): it was Google Maps on Android from the very top of the
    screen, starting on the next meeting's pin or on the country of the phone's region setting.
    The Maps key (`GOOGLE_MAPS_ANDROID_API_KEY`) is still needed for New meeting's map.
  - **"Hi, (name)" on a white pill** floating on the map near the top (centred; at the top left since the look's step 1, and only words with no pill since 18 December, see "In progress"), with a soft shadow:
    it opens the account (lavender grey while pressed; a long name ends in "…").
  - **A white sheet** over the map's bottom, from 48% of the screen's height down, with rounded top
    corners and a soft shadow, the map running on under its corners: "Your meetings" (the screen's
    title), and "Create meeting" pinned at its bottom, 44 high with square corners, which opens New
    meeting. The sheet scrolls by itself on a short phone; it can't be pulled up yet (no handle).
    Phase 3 filled it in (below).
  - With no connection it shows the same "No connection" view as the account screen.
- **Phase 3: a meeting from one sentence** (18 December, the owner's decisions in
  [decisions.md](decisions.md); how it works in [plan-v1.md, Phase 3](plan-v1.md#phase-3-create-with-the-main-screens-meetings)):
  - **Database** (`supabase/migrations/20261218174528_meetings.sql`): the `meetings` table, read only
    by its organiser (row level security), written only through `save_meeting()` and
    `delete_meeting()`, which need a live session, an account and the current terms. Lengths, plain
    characters (no control or direction-changing characters), a real time zone, a start from an hour
    ago to two years ahead, and no edits a day after a meeting started, all checked in the database.
    Daily limits per account: 10 AI uses, 5 new meetings, 20 address look-ups. The map point is
    written only by the server (the service role), only while the address is still the one looked
    up; a changed address clears it. A job every hour deletes meetings 30 days after they start,
    clears points found 30 days ago (Google's limit) and old limit counters, so nothing is kept past
    its 30 days. 65 database tests, and 30 deliberate breakages of the migration, each caught by them.
    A refused save is answered without the row, so the database log never gets a meeting's address
    or link id.
  - **Server functions** (Supabase Edge Functions, Deno): `meeting-ai` sends the sentence (and the
    current details, when changing by sentence) to Claude Haiku 5.5, which must answer in a fixed form;
    the answer is cleaned and checked again; the sentence is never stored or logged. `locate-meeting`
    asked Google's Geocoding for the address's point and saved it (replaced by `find-place` on 18
    December, see "In progress"). Both refuse a request with no
    session (401), no account or old terms (403), or over the limit (429). The shared rules
    (`supabase/functions/_shared/`) are the same file the app uses, with unit tests that check they
    match the database's.
  - **In the app**: New meeting (one sentence, "Fill it in" or "Type the details myself", then the form
    to check: every field by hand, the date and time, or "Change it with a sentence"; then "Post
    meeting"). The AI's summary is marked "Summary for guests, written by AI", can only be removed by
    hand, never typed, and is dropped when another field is changed by hand. The meeting screen
    (details, Edit while it's upcoming, Delete with a second tap), and Edit meeting. The main screen's
    sheet: "What's the plan? One sentence" with four idea chips (it opened New meeting with the
    sentence, passed in memory, never in the address, so a forwarded link can't write a meeting, and
    forgotten once New meeting shows it; since 19 December the box only opens New meeting, and an
    idea's start is what is passed), a
    "Next up" card, Upcoming and Past tabs, and a pin on the map for each meeting with a point, on a
    soft pastel map style (Android). The map never shows anything but places organisers typed.
  - **Checked** (local Supabase, local Edge Functions, a stand-in server for Anthropic and Google): the
    functions' refusals and answers, the limits, the point flow; a browser walkthrough at 390 by 844
    from the main screen's idea chip to a posted, edited and listed meeting, with no console errors.
    Unit tests for the shared rules, including Israel's clock change.
- **Shared pieces** in `src/ui/`: new, `NameButton` (the "Hi, (name)" pill, 48 high or more with a bigger text size; only words since 18 December); Button's
  `square` (no rounded corners; removed again the same day, when "Create meeting" got corners of 8); theme entries for the map's share of the screen, the pill's height and two shadows
  (under what floats on the map, over the map's bottom edge; all three gone since, with the pill and the sheet). Removed with the old main screen: the
  round initial, the photo card, the empty-list card, the greeting by the clock and the date, the
  section title, the photo (`assets/photos/friends.jpg`), the pink glow, the pale pink, one text
  style and Button's arrow; and with the loud version that followed, Pacifico (the handwriting
  font) and every piece of that look.
- **Checked** (18 December, in a browser at 390 by 844 and 320 by 568, against the local Supabase,
  logged in as a test account): the map's place from the top of the screen, running 24 under the
  sheet's corners; the pill centred on it, white, 48 high, Inter; a 34-letter name cut with "…"
  inside the pill on a 320-wide screen; the sheet's corners (24) and shadow; one title ("Your
  meetings"); "Create meeting" 44 high with square corners, opening New meeting, and Back
  returning; the pill opening the account; no console errors. UI unit tests pass (every text
  style uses a font that is loaded, every text colour reads at 4.5 to 1 but the owner's exception).
  **Not checked on a phone or emulator**, so Google's map itself has never been seen in Metz.
- **Account deletion** is two taps from the main screen (the name, then "Delete my account"),
  written into [account-deletion.md](../legal/account-deletion.md).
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

- Phase 3 is pushed (18 December), after the owner tried it in the web preview (a stand-in for the
  AI there, simple rules, not Claude).
- **The look, step 1** (18 December, pushed): by his ask, making the app look and feel
  better and bring people back, from Gemini's drawings he liked, in three steps. Step 1, built:
  - **The Folded Pin logo** (his pick of Gemini's six) as the app icon, Android's adaptive and themed
    icons, the splash screen (white on pink), the browser tab, and beside "metz" in the app
    (`src/ui/Logo.tsx`). Expo's logo is gone, the iOS one too.
  - **The main screen restyled** to Gemini's drawing ([decisions.md](decisions.md) lists what was taken
    and what was left out, and why): the pill at the map's top left, the logo by the title, a send
    arrow in the sentence box (since replaced by the box for Metz AI, below), ideas with an emoji, "Next up" on a soft
    card with a pink-orange countdown pill and the mark on a soft pink tile, tabs with a line under
    the chosen one, and how soon each upcoming meeting starts. The countdown
    (`countdown` in `src/features/meetings/when.ts`) counts days on the calendar of the meeting's time
    zone; 7 unit tests, each rule seen failing once (4 breakages).
  - Checked: typecheck, lint, the unit tests, and the web preview at 390 and 320 wide (with meetings,
    with none, the Past tab, the send arrow opening New meeting), no console errors. On a 320-wide
    phone "Your meetings" takes two lines beside the logo. **Not checked on a phone**: the icons, the
    splash and the screen were only seen in a browser and as drawings of the icon files.
  - **The big map is off the main screen** (the owner's ask, 18 December, after step 1): a white page
    in the shared screen frame, with **a still map strip 100 high and the full width at the very top** (taken off later the same day, see below)
    as decoration (Google's map with the meetings' pins on Android, the drawing on the web preview),
    then the pill and the logo, then the rest as above. The strip on a phone, and Google's logo on it,
    were never seen (no Android build has run).
  - **"Hi, (name)" without its pill, a smaller logo, and the box for Metz AI** (the owner's asks,
    18 December): the greeting is only words, a wave and an arrow, with no background even while
    pressed, "Hi," in an elegant italic (Playfair Display, a new font file) and the name in the
    titles' font; the logo is smaller; the map strip fades into the page. The sentence box is now the box
    for Metz AI (`src/ui/PromptBox.tsx`): a ring of Metz's colours turning slowly around it, a soft
    glow, "Metz AI" with a sparkle, and a send arrow on a square with round corners that can't be
    pressed while the box is empty. "Create meeting" sits on a soft grey dock with a dashed line
    along its top (`Screen`'s `dock`, only on the main screen). Checked in the web preview at 390 and 320 wide: the ring turns, stands still when the
    browser asks for less motion, the arrow is off while empty and on after an idea, and opens New
    meeting; no console errors. **Not seen on a phone**: the turning ring (React Native's own
    animation on the phone's screen thread, the gradient drawn by the new architecture), the glow,
    and the fade over Google's map.
  - **The wave by the name is a picture**: Microsoft's flat waving hand from Fluent Emoji (MIT
    licence, `assets/images/LICENSE-fluent-emoji.txt`), the owner's pick after Gemini's hands
    looked bad, in place of the phone's 👋. **"Create meeting" has corners of 8**, a little round (the
    owner's ask), like the app's other buttons.
  - **Step 2: New meeting and "Check your meeting" in Gemini's look** (18 December, pushed;
    [decisions.md](decisions.md) lists what was taken from the drawings, left out and kept): a white
    page, the title in the titles' font, a plain Back; New meeting's sentence in a big lavender-grey
    box with a line on what Metz AI does; on "Check your meeting" (and Edit meeting, the same form)
    every box shows its name inside, small and in capitals, the date as day, month and year boxes
    with the day's name under them ("Friday 25 December", `dayOf` in `when.ts`, 2 unit tests, seen
    failing 4 ways), an empty box's grey example starting "Add", and the AI's summary on a white
    card marked "Written by AI". The buttons are the usual ones (44 high, corners of 8). "A Soft and
    rounded" is gone with its pieces (the soft page, the white card, the round Back, the big Inter
    title, the large buttons, two shadows). Checked in the web preview at 390 and 320 wide: the
    sentence to the filled form, the form by hand, a missing title's problem, the focus border, no
    console errors. A separate checker compared both screens with the drawings and the rest of the
    app; its findings are fixed (a box's name now gets room that grows with the phone's text size, the
    "Written by AI" mark is grey and shows only with a summary, a thin line runs above "Post
    meeting", the decisions say exactly which examples start "Add"), and it found the account
    screens' code unchanged in what they draw. **Not seen on a phone**, nor with a large text size.
  - **Faster, shorter New meeting** (18 December, pushed; the owner's asks, rows in
    [decisions.md](decisions.md)):
    - **The day**: Day and Month in one box split by a line, then Time, no year, with Today, Tomorrow and the weekend under them
      (`DayTimeField`, `nextDate` and `quickDays` in `when.ts`).
    - **What it is**: eight kinds with an emoji (a new `kind` column, checked by the database; the AI
      picks one; chips to change it). The meeting screen shows it before the day.
    - **One summary for guests** in place of the description and the notes: at most 300 characters,
      written by the AI and editable, "Written by AI" only until it is edited (`summary_by_ai`).
    - **A map where the place's box was, with the place's name and the address under it** (Android;
      first under the address, moved up the same day): a tap sets the pin and writes the address; a typed address
      moves the pin. One server function, `find-place`, asks Google's Geocoding API both ways (20 a
      day per account, shared with typed addresses); the point now travels with the meeting through
      `save_meeting` and is checked by the database. `locate-meeting` is removed. On the web preview and
      iPhone a drawing of streets stands in its place, marked "The map shows in the Android app"
      (Google's terms keep its look-ups off other maps).
    - **Faster AI**: thinking off, low effort, a short summary and a 15-day calendar in the message.
    - **While it fills in**: the form's shapes glow, a line says what the AI is doing, a true tip
      changes each time, then the boxes appear one after another.
    - Migration `20261218230000_meeting_kind_and_point.sql` (removes the description, notes and the
      looked-up address; adds the kind and the AI mark; `save_meeting` takes the kind, the AI mark and
      the point; `use_geocoding()`); 85 tests in `40_meetings.test.sql`, and 13 breakages of the
      migration, each caught. Unit tests for the kinds, the point check, find-place's request and
      Google's answer, the calendar, `nextDate`, `quickDays`, `typedTime`, and the form's rules
      (`form-of.ts`), each seen failing once.
    - **Not seen**: the map picker itself (Android only, never built, needs the Maps key), the real
      Geocoding API both ways, and the real AI's kinds and summaries.
    - **A brighter look** (the owner's asks, 18 December, pushed): every input box is white with a
      soft grey edge and a faint shadow, on every screen, sign-up and log-in included (`field` and
      `fieldEdge` in the theme); each kind chip has a 3D object (Microsoft's Fluent Emoji 3D, MIT,
      `assets/images/kinds/`, 120-pixel files) a little bigger than the chip and sits over its left
      edge, half out of it and a little raised (the owner's drawing); the kind and quick-day chips are
      radio buttons to screen readers. Checked in the web preview at 390 and 320 wide, sign-up and log-in too, no console
      errors; the theme test checks every text colour on white (seen failing). **Not seen on a phone.**
    - **The security review of this work** (an independent reviewer, 18 December): no critical, high
      or medium findings, four low ones. Fixed: a cleared map point could come back, or its 30 days
      start over, when a meeting was saved again (`keep_point`, 3 database tests and 3 unit tests, seen
      failing); NUL slipped through the character checks (seen failing); the legal pages now say an
      address the AI filled in goes to Google as soon as it is there, before posting, and that map taps
      count in the 20 look-ups. Written down below: the "written by AI" mark rests on the app.
      A second independent review of those fixes found nothing above low: the same point sent again
      now keeps its time in the database too (a backstop, 2 tests), a unit test checks what the app
      sends to `save_meeting` (seen failing), and the legal pages now say exactly when an address
      reaches Google (on leaving the box, the AI's answer, before posting, and each time Edit meeting
      opens for a meeting with no point) and that Edit meeting's map taps count too. Written down
      below: a modified app can still send a cleared point back, and a NUL can put a meeting's text
      in the database log.
  - **A success check** (the owner's ask, 18 December, pushed; after a new account no longer since
    19 December): after a new account and after posting a new meeting, a white page where a pink-orange circle pops in, a soft ring spreads out
    of it, a white tick draws itself, and "You’re in! Welcome to Metz, (name)." or "Meeting posted!"
    with the title rises in; then the main screen or the meeting opens by itself (`src/ui/Success.tsx`).
    The phone gives a light "success" tap as the tick finishes (`expo-haptics`, new: Android's own
    confirm effect, or the key-press tap before Android 11; no new permission). With less motion asked for, it all shows at once; with a screen reader on, it waits 5 seconds and the words are read out; if the new account doesn't load afterwards, "Almost there" offers "Try again". Checked in
    the web preview at 390 and 320 wide (posting) and 390 (sign-up), no console errors. **Not felt or
    seen on a phone**: the tap, and the animation on the phone's screen thread.
  - **No scroll bars anywhere** (the owner's ask, 18 December, pushed): `Screen`'s scrolling
    area hides its bar, and on the web `src/ui/hide-scroll-bars.web.ts` adds one style rule for every
    other one. Checked in the web preview at 320 wide with the browser's own bars on: a test box shows
    a 15-pixel bar without the rule and none with it, and the long form shows none.
  - **"Happening now" on the Next up card** (the owner's ask, 18 December, pushed): from a
    meeting's start until 3 hours after, the card's pill says "Happening now" with a small white dot
    that pulses, and a soft pink-orange glow breathes around the card; still with less motion asked
    for (`src/features/meetings/Live.tsx`; `isLive` and `nextLiveChange` in `when.ts`, 2 unit tests,
    seen failing 3 ways). The screen switches by itself at the start and at 3 hours of any upcoming
    meeting (`useLiveClock`), and Next up is the first meeting happening now or still to come, so a
    second meeting that day gets the card (`pickNextUp`, `soonestLiveChange`; 2 more unit tests, seen
    failing 3 ways). The pulse stops while another screen covers the main screen. **Not seen on a
    phone**: the pulse on the screen thread. (Since 19 December the card is a ticket, the dot is the
    links' pink, and the glow is gone: see "A calmer main screen" below.)
  - **No map on the main screen** (the owner's ask, 18 December, pushed): the strip at its top
    and the meetings' pins are gone (`MeetingsMap` removed, with the theme's strip height and fade and
    `Screen`'s `top`); the page starts under the usual top bar like the other screens. The only map
    left is New meeting's and Edit meeting's (Android), and the legal pages now say so: the main screen
    no longer contacts Google.
  - **Interests and "Ideas for you"** (the owner's asks and answers, 18 December, pushed; rows
    in [decisions.md](decisions.md)): an organiser chooses what they like to do from 18 fixed
    interests (`src/features/account/interests.ts`), asked once in place of the main screen (right
    after a new account, and once after logging in for older accounts; "Skip for now" saves none) and
    changeable from the account screen ("Your interests"). Kept in the account: migration
    `20261218235000_account_interests.sql` adds `accounts.interests` (null: never asked) with a check
    that every value is on the list, and `set_my_interests()` (a live session, an account; tidies the
    list, and refuses more than 18 values or a list of lists before any work on it; a refused value
    never puts the row in the database log); 34 database tests in
    `50_interests.test.sql`, 27 of them seen failing across 19 breakages of the migration (the other 7 are checks of the column's type, the grants and the plain cases). The main
    screen shows four ideas from them (54 written by us, `src/features/ideas/ideas.ts`, picked on
    the phone: nothing is sent anywhere) where Upcoming and Past were; a tap starts the sentence in the
    box for Metz AI; "Other ideas" shows four more. Upcoming and Past moved to "All meetings (n)"
    (`src/app/(app)/meetings.tsx`), and the five fixed ideas under the box are gone. Unit tests for the
    list (it matches the migration's), the picker and the account calls, each rule seen failing once.
    The legal pages list "Your interests" (optional, consent, only you and Metz). Checked in the web
    preview at 390 and 320 wide: the step, choosing, Continue, the ideas, a tap filling the box,
    Other ideas, All meetings, editing from the account, skipping (not asked again after logging back
    in); no console errors. **Not seen on a phone**, nor with a screen reader.
    **One big idea card** since 19 December (the owner's pick of four looks): one idea at a time on a
    white card like the boxes (first pink-orange, which he found too colourful) with "Use this idea"
    and "Next idea", in place of the four tiles and "Other ideas"; the next idea rises in (all at once
    with less motion asked for). Checked in the web preview at 390 and 320 wide: Next takes each chosen
    interest in turn, Use fills and focuses the box, no console errors. **Not seen on a phone**: the
    rise on the screen thread.
    An independent security review found nothing above low. Fixed: a huge list made the database
    sort it before refusing it (now refused first), a list of lists was flattened instead of
    refused, the "each value once" comment claimed the table checked it (only the function does),
    and opening "Your interests" before the account loaded could save an empty list over them.
    Left as they were: an ended session can still read its own interests until its token expires
    (as for the name), and saving interests doesn't need the current terms (written in the
    migration: they're private, and an account on older terms must still get past the step).
  - **Everyday ideas with their details** (the owner's asks and answers, 19 December, pushed;
    rows in [decisions.md](decisions.md)): each of the 54 ideas now says how many people, about how
    much each pays (shekels in Israel, Free / Low / Medium / Higher cost elsewhere, from the phone's
    region), how long, the best time of day, what to bring, and where (a kind of place anyone can find,
    such as "A park with shade"). The ideas are in `src/features/ideas/drafts.ts`, in the app only
    (nothing is sent anywhere); the card is `src/features/ideas/IdeaCard.tsx`; "Use this idea" starts
    the sentence in the box for Metz AI. Unit tests for the ideas' rules and the details' words, each
    seen failing once. **"Find places near me"** (real places near the phone from Google's Places API,
    with the phone's approximate location) was built, reviewed and then taken out the same day by the
    owner's choice ("Written place only"): its server function, its migration (never pushed), its
    tests, expo-location and the location permission are gone, and the legal pages say again that Metz
    never asks where anyone is. Checked in the web preview at 390 and 320 wide: the details, Use this
    idea, Next idea, no console errors. **Not seen on a phone.**
  - **A calmer main screen, read at a glance** (the owner's asks, 19 December, pushed; rows
    in [decisions.md](decisions.md)): he found the screen "too much as AI generated", and Gemini's
    calmer drawings hard to understand because they had to be read. Now: no "Your meetings" title;
    the next meeting is a ticket on the canvas grey (its time big, the day and how soon beside it, or
    "Happening now" with the pulsing dot; two round cuts and a dashed line; the title and the place),
    `whenParts` in `when.ts` (1 unit test, seen failing); the idea's details are labelled rows
    ("People", "Cost", "Time", "When", "Bring", "Where") under a thin line, no emoji; "Create meeting"
    is the plain main colour (Button's `flat`); the breathing glow around a happening meeting is gone.
    **The box for Metz AI keeps its turning ring of colours and glow** (his ask: "it's the AI part");
    only its sentence is now in the greeting's elegant italic. The dock's dashed line is a shared
    piece now (`src/ui/Dashes.tsx`). No new package or font. Checked in the web preview at 390 and 320
    wide, with a meeting coming up, one happening now and none: the ticket opens the meeting, Use this
    idea fills and focuses the box, the send arrow is off while empty and on after, Create meeting
    opens New meeting, no console errors. **Not seen on a phone**: the ticket's round cuts (they rely
    on the ticket clipping its children) and the dashed line.
    A separate checker found nothing that breaks; fixed from its report: the big time now grows only
    up to 1.3 times with the phone's text size, like the titles; screen readers no longer hear "Next
    up" twice; the shared Heading and Body pieces in place of hand-written text; the idea's line in the
    app's divider grey; ten comments that no longer matched the code. Left as it is: between 3 and 24
    hours after a meeting starts its ticket says "Started" (older wording).
    **Every main button is plain pink now** (his ask, the same day), sign-up and log-in too, and the
    success check's circle; the pink-orange stays only on the box for Metz AI. Checked in the web
    preview at 390 wide: sign-up, log-in and New meeting, no console errors.
    **"All meetings" and the meeting's own screen use the same ticket** (his ask, the same day; one
    shared piece, `src/features/meetings/Ticket.tsx`): a ticket per meeting under Upcoming and Past
    (past ones say "Over" in grey), and on the meeting's screen its title, its kind, the ticket with the
    place's name and address ("No place yet" without one), then the summary for guests. Checked in the
    web preview at 390 and 320 wide: both tabs, a happening, an upcoming and a past meeting's screen,
    one with no place and no summary, the main screen again; no console errors. **Not seen on a phone.**
    **Line icons on "Ideas for you"** (his ask, the same day, for someone who doesn't read the
    language; his pick of two drawn options after the phone's emoji looked "cheap"): a thin grey icon
    in front of each detail's label, the time of day's matching it (`bestIcon` in `details.ts`);
    Lucide's icons in `assets/images/icons/` (ISC licence, its notice beside them); screen readers skip
    them. 2 unit tests (the time of day's icon; every icon file in the theme's grey, plain shapes
    only), each seen failing. **"All meetings" is a white row between two thin grey lines** (his
    drawing), and so is **"No meetings yet"** before there are any (his ask, the same day: "Create one" in
    grey, a tap opens New meeting; it was a grey card). Checked in the web preview at 390 and 320 wide,
    with meetings and none: no console errors. **Not seen on a phone** (expo-image draws the SVG files
    there).
  - **New meeting helps write the sentence, step by step** (his ask, 19 December; his picks "Step
    by step", "The phone", "On tap"; rows in [decisions.md](decisions.md)): a tap on the main screen's
    box for Metz AI opens New meeting, where the same box sits at the top (it no longer takes the
    sentence on the main screen) and four steps under it, What, When, Where and Bring (optional).
    **In Gemini's look since the same day** (the first version, with bars, ticks and chips, "looks ai
    generated", he said): four rows between thin grey lines, each with a line icon, its name and on the
    right what the sentence already says ("Tomorrow, 20:00"); the open row has light grey tiles that
    add their words to the sentence or take them out again (pale pink with a pink edge once chosen),
    "Custom" with a pencil for words of the organiser's own (joined like the tiles': "at Dana's
    place", "bring a ball"), and a tip on what is missing. The phone reads the sentence with simple
    rules in English and Hebrew (`src/features/meetings/sentence-steps.ts`, `SentenceSteps.tsx`;
    nothing is sent until "Fill it in"). Back and Next; "Fill it in" on the last step and on the box's
    arrow, with an arrow on Back and Next and the AI's sparkle on "Fill it in" (his ask; Button's new
    `icon`). A tile that would pass the sentence's 500 characters is refused with a message. "Use this
    idea" opens New meeting on the Where step with the idea's start, **and the AI no longer fills it in
    by itself** (only on a tap). Three new Lucide icons (party popper, calendar with a clock, pencil).
    26 unit tests (English and Hebrew sentences, the tiles' words, an idea's "at", each row's words,
    Custom's), each seen failing once (28 breakages in all), and the icon test covers the new files.
    Checked in the web preview at 390 and 320 wide: the box opening New meeting, each step's tiles,
    Custom (a place, then swapped for "My place"; a thing to bring with Enter), the 500-character
    limit, Back and Next with their icons, the rows following typing, Fill it in, an idea, Create meeting; no console
    errors. **Not seen on a phone**, nor with a screen reader. The rules can miss unusual wording
    (they only guide: the AI and the organiser's check decide), and the tiles write English only,
    until the Hebrew version.
  - **"Hi, (name)" on a tonal pill** (his pick of Gemini's three headers, 19 December; a row in
    [decisions.md](decisions.md)): the canvas grey with corners of 8, "Hi," in grey italic, the name
    in the titles' font at the size of "metz", a small arrow; no waving hand (the picture is deleted).
    The pill is 36 high in a button 44 high, and still opens the account; a long name still ends in
    "…". Checked in the web preview at 390 and 320 wide, no console errors. **Not seen on a phone.**
  - **A test APK for the owner's phone** (19 December, the `demo` build profile; a row in
    [decisions.md](decisions.md)): the pretend backend of the online preview is now in the app
    (`src/lib/preview-backend.ts`), used only for the made-up address, and refused by production builds
    (a test, seen failing). Checked on the web build without the old injected script: log in, interests,
    the name pill, rename, New meeting's steps and Fill it in, at 390 and 320 wide, no console errors.
    **Built on EAS** (19 December, `@justariel/metz`, build `e9ea0ebb`, about 23 minutes; the Google
    sign-in library and Expo's map package compiled for Android for the first time). Not yet seen
    running on a phone. The independent security review of this batch (19 December) found nothing
    above low, and two lows, both fixed: every build had the test package, production too (now a
    production build stops until the final name is set, and the made-up address works only with the
    `.test` package; 2 tests, seen failing), and the map could never show on Android, because Expo
    leaves the key's part of the config out of what the app reads (now a plain flag,
    `extra.googleMap`, never the key; `src/features/map/has-map.ts`, tests seen failing; checked with
    Expo's own config loader).
  - **Wider pages, and motion between them** (his asks after trying the test APK, 19 December; a
    row in [decisions.md](decisions.md)): the sides of every page are 12, not 24; the main screen's
    parts rise in one after another when it appears; after the interests step it slides in from the
    right like a new screen, and so does New meeting's form ("Fill it in", "Type the details
    myself"), with the sentence sliding back after Back; the idea can be swiped left for the next one
    (it follows the finger; "Next idea" moves it the same way). Still when the phone asks for less
    motion. React Native's own `Animated` and `PanResponder`, no new package. Checked in the web
    preview at 390 and 320 wide and with less motion asked for, frame by frame: the slide, the rise,
    a short drag springing back, a long one changing the idea, an up-and-down drag only scrolling,
    the form's slide in and back, the sides at 12; no console errors. **Not seen on a phone**: the
    swipe inside the scrolling page (Android's own scrolling could take a slow sideways drag), and
    the motion's smoothness there (the drag runs in the app's JavaScript, not the screen thread).
  - **Check your meeting in Gemini's "Clear Sections"** (his pick of three directions, 19 December; a
    row in [decisions.md](decisions.md)): the form (and Edit meeting's) in four soft grey cards, What,
    When, Where and Summary for guests, each group under a small heading with a line icon and, on the
    right, "Required" (the title only), "(optional)", the day written out or the AI's mark; a row for
    Metz AI under the title that opens the box to change it with a sentence; "1. What · 2. When · 3.
    Where" under it; the boxes' names above them, examples starting "e.g." in a faintly grey empty box;
    the kinds as tiles two to a row; Day, Month and Time with the quick days under them; the place's
    name, the address, then the map; the summary's count. `src/features/meetings/FormCard.tsx` (the
    cards and headings), `DayTimeField` rewritten, Field's `tintEmpty`, the theme's `fieldEmpty`, three
    more Lucide icons (the icons test covers them, seen failing). No new package. Checked in the web
    preview at 390, 360 and 320 wide: the form by hand and filled by the AI's stand-in, the row for
    Metz AI opening its box (focused), choosing a kind, a quick day writing the day in the heading, the
    summary's count, a missing title's problem, the shapes while the AI works; no quick day's name cut,
    nothing wider than the page, no console errors. **Not seen on a phone**: the map at 112 high
    (Android), the ring's gradient there, and the tiles with a large text size.
  - **The account screen as a profile, in Gemini's "Minimal Profile Ledger"** (his pick, 19 December;
    a row in [decisions.md](decisions.md)): the initial on a soft circle, the name big with a pencil that
    makes it editable where it is and turns into a tick that saves it (his ask, the same day: no card
    or Cancel and Save buttons; a new Lucide icon, check, covered by the icons test, seen failing), the email and "Member since", "2 Coming up · 3 In
    the last 30 days" between thin lines (counted on the phone, no database change; `meetingCounts`,
    `memberSince` and `initialOf` in `src/features/account/profile.ts`, 8 unit tests, seen failing 7
    ways), "Your interests" as grey tags on a card with "Edit", the legal pages and Log out as lined
    rows, and "Delete my account" in red words opening a sheet over the dimmed page (`Profile.tsx`;
    React Native's own `Modal`, no new package). The card is shared now (`src/ui/Card.tsx`). Checked in
    the web preview at 390 and 320 wide: the numbers with five pretend meetings, the pencil (the name
    focused in place, the tick closing it unchanged, an empty name's problem, Escape, a new name saved
    by the tick and by Enter), Edit
    opening the interests, the sheet (password focused, an empty password's problem, Keep and a tap on
    the dimmed page closing it and forgetting the password, deleting going back to Sign up), Log out;
    nothing wider than the page, no console errors. **Not seen on a phone**: the sheet with the keyboard
    on Android (edge to edge), and with a large text size.
  - **Sign-up, log-in and reset in Gemini's "Structured Flow", with fewer screens** (his asks and
    picks, 19 December; rows in [decisions.md](decisions.md)): sign-up is three screens, the email
    (Google above it on Android), About you ("1 of 3": the name, the date of birth, the password and
    the terms, each box with its small name above it and no grey cards, his ask after trying it; one Continue checks it all, refuses an under-16 before
    anything is sent, and sends the code) and the code ("2 of 3", "Send a new code in 0:59", "Wrong
    email? Change it"); then straight to the interests ("3 of 3", the chosen ones near-black with
    white words, no emoji): **no welcome page after a new account**. Forgot password is two screens:
    the email, then the code and the new password together ("Save and log in"); the code is kept only
    on that screen. Log in: the logo, "Log in", the email and password, "Forgot password?" on
    the right, Google under "or", "New to Metz? Sign up". "Not yet" has a clock on a soft circle and
    says Metz is for 16 and over and the date. `src/app/(auth)/sign-up/about.tsx` replaces the
    birthday, password and name screens; `reset-password/code.tsx` takes in the new-password screen;
    new shared pieces: `Screen`'s `step` pill, `Chip`'s `dark`, `NotYet`, `resendLabel` (2 unit tests,
    each seen failing). The steps' shared memory no longer holds the password or a reset's code. No new
    package. Checked in the web preview at 390 and 320 wide: the whole sign-up to the main screen, a
    weak password and missing terms on About you, "Wrong email? Change it" (the email kept, the rest
    forgotten), the interests' colours, log out, log in's look, Forgot password with the email carried
    over, a weak new password, Back forgetting the code and the password, the under-16 stop on a fresh
    phone; nothing wider than the page, no console errors. **Not checked**: a wrong reset code (the
    preview takes any 6 digits), Google's row (Android only), a phone.
    An independent security review found nothing critical or high, and one medium finding: "You must
    be 16 or older" beside the date of birth (from the drawing) told an under-16 which year to type;
    both screens are neutral again, and a test reads them for the age (seen failing). Its low
    findings, fixed: a reset code asked for twice in a minute said "Too many tries" only for an email
    with an account (now it looks sent, a row in [decisions.md](decisions.md); the risk assessment
    says so); the draft kept the password after the code worked (now dropped then, the code step
    keeps its own copy); a code session was left on the phone when the password then couldn't be set
    (now forgotten at once, best effort offline), and the reset screen kept the used code in its
    boxes; the keyboard's Enter skipped the button's limits, and About you carried on after Back
    while the code was being sent. 5 unit tests, each seen failing. The fixes haven't had a second
    review yet. Left as it is: an under-16 types
    the name and password before Continue checks the age (nothing is sent either way).
  - Next: step 3 (an emoji for each kind of meeting on the main screen, now that the kind exists).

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
5. **The Google Maps key**, before New meeting's map can show in a build: in the same Google
   Cloud project as Google sign-in, enable the Maps SDK for Android, make an API key restricted to
   Metz's package and signing keys (SHA-1) and to that one API, set a budget alert, and put it in
   the EAS environments as `GOOGLE_MAPS_ANDROID_API_KEY`. Steps in
   [google-play-launch.md](../google-play-launch.md).
6. **Two keys for phase 3**, in the hosted Supabase project's Edge Function secrets (Project Settings,
   Edge Functions, Secrets), never in the app, never in a chat: `ANTHROPIC_API_KEY` (from the Claude
   Console, with a monthly spending limit set there) and `GOOGLE_GEOCODING_API_KEY` (a second key in
   the same Google Cloud project, restricted to the Geocoding API only, with a budget alert). Without
   them the AI answers "not available" and no pins show. Steps in
   [google-play-launch.md](../google-play-launch.md).
7. **Decisions for later phases** (the Supabase region, the app's category on Google Play): listed in
   [decisions.md](decisions.md).
8. **The domain**, needed for the meeting links (phase 4), after the trademark search.
9. **The Android package name**, before the first production build: until it is in `app.json`, a
   production build stops (test builds use `com.zqh7y.metz.test`).
10. **GitHub security settings**: private vulnerability reporting, Dependabot alerts and security updates
    (Settings, then Security).
11. **A lawyer's review** of the legal documents before launch.
12. **Business steps** in [`docs/legal/business-checklist.md`](../legal/business-checklist.md): trademark
    search for "Metz", accountant, domain and professional email, two-factor sign-in on every account.
13. **For the lawyer, from phase 3**: Anthropic's terms (what it keeps and for how long, zero data
    retention, its data processing addendum) and Google's limit on keeping map points, both in the data
    inventory's `toConfirm`.

## Next

1. Phase 4 (the link and the meeting page, in the app and on the web), when the owner says go, then
   the rest, phase by phase, as [plan-v1.md](plan-v1.md) lists. It needs the domain.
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
- **Phase 3 for real**: the real Anthropic API (Claude Haiku 5.5, its fixed answer form, its
  refusals, the quality of Hebrew sentences, the cost per sentence) and Google's real Geocoding API
  were never called, only stand-ins that answer like them. The Edge Functions ran only on the local
  runtime, never on the hosted project. Before launch, with the keys: fill in ten real sentences in
  Hebrew and English, check each answer, and look at the Anthropic Console's usage. On a phone: the
  time zone conversions (Hermes's `Intl` time zones; only Node and the web build ran them), the
  pins and the pastel map style on Google's map, and the clean-up job on the hosted project.
- The main screen and New meeting on a phone: only the web build has run. In particular Google's
  map in New meeting (never drawn in Metz: no Android build has run, and it needs the Maps key),
  where it starts (the country's box, or the meeting's pin), the soft glow around the box for Metz AI (React Native
  0.88 draws `boxShadow` with the new architecture; on the web it is CSS), and the sentence box
  growing past its height by itself with a long sentence (React Native's own behaviour, not seen
  here). On the web, the sentence box grows only where the browser has CSS
  `field-sizing` (Chrome, Edge, Safari): in Firefox it stays one row and scrolls.
- The session encryption on a real phone. Tested in Jest with fakes, and Expo's native code was read,
  but no Android or iOS build has run it.
- No EAS build has been made yet.
- The dev container's Docker-in-Docker feature (couldn't be tested here).
- The Android manifest merged from every library in a real build. Only the manifest `npx expo prebuild`
  generates was checked; libraries can add permissions at build time. Check the built app's permissions
  before submitting. Known already: Google's map library (Play services maps) adds `ACCESS_NETWORK_STATE`
  (a normal permission, no prompt; `expo-image` declares it too) and a request to see whether the
  Google Maps app is installed; the inventory's permissions list and the Data safety page must match
  what the built app really asks for.
- The database test template (`.claude/skills/db-change/test-template.sql`) on the real Supabase stack. It
  was run only against a local Postgres, with pgTAP installed after the migrations as on the real stack.
- The Claude hook in `.claude/settings.json` running live: it was tested by piping input to it, and loads
  only in sessions opened in this repository.

## Known issues to fix

- **The terms changed on 18 December** (Google's notice for the map), and accounts made before
  keep the older version: nothing asks them to accept the new one yet (the notice before a change of
  terms is still planned). Only test accounts exist today. Before launch, delete every test account, or
  build the step that asks for the new terms, so that no account uses the app on older terms. Since
  phase 3 the database refuses to make or change meetings for such an account, and the app says
  "Our terms changed since you signed up", with no way to accept them yet.
- **The "written by AI" label rests on the app**: the database can't tell a summary the AI wrote from
  one typed in, so a modified app could save any summary with `summary_by_ai` set, and it would show
  with the label. The real app sets it only while the summary is the AI's own words. Before guests see
  meetings (phase 4), the reviewer's way to close it: `meeting-ai` signs the summary it returns (an
  HMAC with a key kept in Supabase Vault), and `save_meeting` keeps the mark only with a valid
  signature for that exact summary. Likewise the map
  point: the database checks it is a real point, not that it matches the address (a modified app could
  pin an address somewhere else; only the organiser's own meeting). And a modified app can send back a
  point the 30-day clean-up cleared, with a new 30 days (the real app never does: it sends "keep it");
  closing it would mean find-place signing each point with the time it was found, like the summary
  above.
- **A NUL character from a modified app can put a meeting's text in the database log**: the app and
  the server functions refuse it, but sent straight to `save_meeting` it fails in the API's JSON
  reading, before the function's own error handling, and Postgres's error context quotes the nearby
  JSON (the address, for one). Only the sender's own meeting. Fix with the display-name one below.
- **Edit meeting looks up the address each time it opens** for a meeting with an address and no
  point, even when nothing is saved and even when Google found nothing before, and each time counts in
  the 20 a day. Which point the screen sends (kept, new or none) is checked by the browser walkthrough
  and by `keepsPoint`'s and `saveMeeting`'s unit tests, not by a test of the screen itself.
- **An address from a map tap comes from Google** (reverse geocoding) and is kept with the meeting
  like a typed one. Google's Maps Platform terms limit keeping Google's content (30 days for points);
  whether such an address may be kept longer is in the inventory's `toConfirm`, for the lawyer.
- **Before guests see meetings (phase 4)**, from phase 3's security review: an organiser can word the
  sentence so the AI's summary says what they want, links and phone numbers included, and it still
  carries the "written by AI" label (refuse or remove links and phone numbers in what the AI writes,
  as for guest names); and meeting texts allow any number of accent marks on one letter (Hebrew vowel
  points need a few; limit them as the display-name rule does).
- **A refused display name is written into the database log**: the accounts table's check fails with
  the whole row (the account's id, the name) as its detail, which Postgres logs. Meetings now catch
  theirs (phase 3); `create_my_account` and renaming need the same, in a migration of their own.
- **The pretend backend's code ships in every build** (`src/lib/supabase.ts` imports
  `preview-backend.ts`), production too, where it never runs: it is used only for the made-up
  address, which production refuses, and the real Supabase checks every token's signature. Load it
  only for that address before launch, to keep it out of the store app.
- **The server functions have no lockfile**: their two packages are pinned to exact versions, but what
  those packages use is fixed only when the functions are deployed. Add a Deno lockfile before launch.
- **An AI use counts even when the AI fails**, and an address look-up counts even when Google fails or
  finds nothing: the use is counted before the call, so nobody can dodge the limit by making calls
  fail. A bad day at Anthropic could use up someone's 10.
- **A meeting's time zone is the phone's**, not the place's: a meeting planned for another country
  is saved in the organiser's own time zone (the time shown is right for the organiser). Phase 4's
  page for guests will need to show it with its zone.
- **The phone's language and the AI**: the AI writes in the language of the sentence; the screens are
  in English only until the Hebrew version.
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
- The Folded Pin logo (the app icon, 18 December) hasn't been searched as a trademark: add it to the
  trademark search for "Metz" before launch. It was drawn from Gemini's picture; Google's and Gemini's terms on who owns what Gemini draws are for the lawyer to
  confirm.
- Some packages came with the Expo template and nothing uses them yet (marked in
  [tech-stack.md](tech-stack.md)), and Reanimated is unused since the screens were
  rebuilt without 3D or motion. Remove the ones still unused before launch.
- The "Continue with Google" button uses the system font (Inter) where Google's guidelines ask for
  Google Sans, which other apps may not bundle; check the guidelines again before release.
- Node 22's support ends in April 2027: move the tools to Node 24 before then.
- `npm audit` reports 22 moderate issues, none high or critical. All trace back to `glob` and `minimatch`,
  file-matching libraries used by Jest and Expo's build tools, not bundled into the app. Re-run
  `npm audit` after each Expo or Jest update.
- The app needs an in-app screen listing open-source licences (MIT, Apache, the SIL Open Font
  License of Inter, Bricolage Grotesque and Playfair Display, the MIT notice of Microsoft's
  Fluent Emoji for the eight 3D kind pictures, and the ISC and MIT notices of
  Lucide's line icons on the ideas, New meeting's steps and Check your meeting, require it) before launch.
- **The white boxes' edge is faint**: the soft grey `#D9D9E4` reads at about 1.4 to 1 on white, below
  the 3 to 1 WCAG asks of a field's outline (the lavender fill it replaced was about 1.25 to 1, so no
  worse). The box's name (inside it, or above it on Check your meeting), its example text and the
  shadow still mark it; the focus border
  reads at 3 to 1. A darker edge (about `#8E8EA0`) would meet 3 to 1 if needed.
- Nothing alerts when a clean-up job fails (unfinished sign-ups, sign-in records): a failed run is only
  a row in `cron.job_run_details`. Add an alert before launch (in the incident plan's to-do list).
- A registered "METZ" trademark for consumer electronics (class 9) appeared in search results, not
  verified. Search before investing in the name.
