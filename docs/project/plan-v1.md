# Plan for the first version

**Status: accepted; phase 1 is done; phase 2 (accounts) is built; phase 3 (create) is in progress.** Written 2026-12-17 from the
owner's concept ([overview.md](overview.md)) and decisions ([decisions.md](decisions.md)). Each phase
starts only when the owner says so.

## What the first version does

1. **Sign up** (organisers only): email and password, email confirmed, 16 or older, terms accepted.
2. **Describe the meeting in one sentence.** The AI fills in the title, date, time, place, description,
   notes (what to bring, rules) and a short summary for guests. The organiser can also type the details
   by hand: then nothing goes to the AI, and the page has no AI summary. If they edit by hand after
   using the AI, the summary is removed unless they ask the AI to write it again.
3. **Check and fix** the details: by hand, or with another sentence ("move it to 20:00").
4. **Post** and get a link. Share it anywhere.
5. **Guests open the link**, in the app or in any browser: the summary, every detail, the address with a
   "Show map" button, buttons to open it in Google Maps or Waze, and who's coming.
6. **Guests tap "I'm coming"** and type a name, no account needed, agreeing to the community guidelines.
   Names that look like a phone number or a link are refused. They can take their name back from the
   same phone or browser, even after the page has closed.
7. **The organiser** gets a notification (without names), sees the list, can remove a name, edit, cancel,
   or turn the link off or replace it.
8. **After the meeting**: the link stops working 1 day after the meeting; everything is deleted 30 days
   after.
9. **Anyone with the link can report a meeting.** Reports go to a queue that Artem works through.

Not in the first version: finding meetings, chat or messages, photos, guests' own accounts.

## My defaults, in place unless you disagree

| Default | Why |
|---|---|
| **No location permission at all.** The only place stored is the meeting's, typed by the organiser | The app never needs to know where anyone is. One less permission, one less thing to declare |
| **Text only, no photos** | Photos bring the worst illegal content (images of child abuse) and need scanning |
| **No chat or messages** | Metz gives nobody a way to message anybody, so there's nothing to block or groom through |
| **The AI never posts by itself.** The organiser checks every field first | The AI can misread a time or an address |
| **The organiser's sentence isn't kept** once the details are filled in | Only the details are needed |
| **The birth date is checked at sign-up and not stored**, only "confirmed 16+ on this date" | Minimum data |
| **The organiser's display name is shown** on the meeting page | Guests need to know who invited them |
| **The link is random and long** (at least 22 characters), can be turned off or replaced | It can't be guessed; a forwarded link can be cut off |
| **Search engines can't list meeting pages**, and chat previews show only "You're invited" | Details stay with people who open the link |
| **Daily limits** on AI use, new meetings and "I'm coming" taps | Against spam and an AI bill run up by abuse |

## Safety review

Following the `feature-safety` skill. What could go wrong, and what stops it:

| Who | What they could try | What stops it |
|---|---|---|
| An adult after a minor | Send a teen a link to a meeting | Metz adds no way to contact anyone. Reports about children are reviewed first. Child abuse content banned in the terms and reported to the authorities |
| A stalker | Use a forwarded link to learn where a group will be, and who | The organiser can turn the link off or replace it; the page closes a day after; no live location ever; the page warns guests that everyone with the link sees their name, so they can use a nickname |
| Someone harassing a guest | Add rude or fake names to the list | Names have a length limit; the organiser removes them; limits per meeting; reports |
| A scammer or spammer | Post fake meetings to lure people, or run up the AI bill | Confirmed email to post; daily limits; reports; banned accounts can't post |
| Someone posting illegal content | Illegal text, or a meeting for something illegal | Text only; terms and community guidelines; the AI declines to fill obviously illegal requests; reports to a person |
| Someone faking things | Change another person's meeting, the guest count, or the meeting's status | Only the organiser can change a meeting, enforced by row level security; counts and status are written only by database functions |
| Someone tricking the AI | Hide instructions in the sentence | The AI has no tools and sees no other data; its answer must fit a fixed form, checked again before saving; the organiser reviews it; guests' words never go to the AI |

**Rules every part must keep:** a report button wherever a meeting appears (app and web); an
account (16+, the current terms accepted) before posting or using the AI, checked by the server: a
signed-in session alone can be someone who never finished signing up; minimum data; private meetings private by the database (an unguessable link and
row level security, never just hidden); nothing the app sends trusted for counts, status, roles or
moderation; no personal data in logs or notification text ("Someone new is coming to your meeting").

**A risk that stays:** guests have no account, so their age is unknown, and their names are visible to
everyone with the link (the owner's choice). Recorded in the risk assessment for the lawyer.

## Data the first version stores

| What | Kept | Who sees it |
|---|---|---|
| Organiser: email, password (scrambled by Supabase), display name, "16+ confirmed" date, terms accepted | Until the account is deleted (whether to keep the terms record longer: the lawyer) | The organiser; Artem for moderation |
| Meeting: title, date and time, time zone, place name, address, the place's map point, description, notes, summary, status | 30 days after the meeting | Anyone with the link, until it closes; then only the organiser |
| Guest: the name typed, when, a scrambled key to take it back | 30 days after the meeting | Anyone with the link, until it closes; then only the organiser |
| Report: reason, text, an optional email to hear the decision, a copy of what was reported | 1 year after the case is closed, longer only for a legal claim or police request | Artem |
| Phone's notification address (push token) | Until sign-out or account deletion | Nobody; used to send notifications |
| Limit counters | 7 days | Nobody |

## Technology to add, and why

| What | Recommended | Why | Also considered |
|---|---|---|---|
| The AI | **Claude, from Anthropic**, called only from our server (a Supabase Edge Function), so the key never reaches the phone | Strong in Hebrew and English; can be made to answer in an exact form (structured outputs) | OpenAI (GPT), Google (Gemini). Claude is made by the company that makes me, so weigh my recommendation with that in mind |
| AI model | **Claude Haiku 5.5**, the owner's choice of 18 December | The cheapest Claude ($0.10 and $0.50 per million words in and out, list prices of Nov 2026), enough to fill in a form | Claude Opus 5.5 (about 40 times the price), DeepSeek (cheaper, but data kept in China and blocked by Italy's regulator in 2025) |
| Address to map point, and the map | **Google Maps Platform** (Geocoding for the point, from our server; the owner's choice of 18 December): best address data in Israel | The page shows the address and a "Show map" button (owner's choice): the map company hears nothing about a guest until they tap it | Mapbox, providers built on OpenStreetMap |
| Notifications | **Expo push notifications**, which use Google's Firebase on Android | Expo's own service, works with what we have | Firebase directly, OneSignal |
| Meeting page on the web, and the link | **The same Expo Router screens, exported for the web**, hosted on our own domain. Android App Links open the app when it's installed | One screen for app and web | A separate website |
| Emails for sign-up | **Supabase Auth's own emails, sent through an email service** chosen with the domain (Brevo recommended: EU company and data) | Supabase's built-in sender is for testing only. Each email carries a code, never a link | Firebase Authentication (checked and declined: see [decisions.md](decisions.md)), Resend, Postmark, Amazon SES |

Every one of these receives some data, so each goes into the data inventory and the privacy policy
before it's built (`privacy-sync` skill), and the owner hears about it first.

## Phases

Each phase ends with every check in the definition of done, an independent review where security is
involved, and a push. The owner says go for each.

| # | Phase | Needs first |
|---|---|---|
| 1 | **Legal and data first**: rewrite the legal drafts and the data inventory for this concept (16+, link-only meetings, guests, the AI, notifications, worldwide), and the risk assessment | Your OK on this plan |
| 2 | **Accounts**: sign up, log in, email confirmation, 16+ check, terms, log out, delete account. How it works: [Phase 2](#phase-2-accounts) below | Nothing: built and tested on the local Supabase; the email service, the domain and a captcha before real sign-ups |
| 3 | **Create**: one sentence to a filled-in meeting, check and fix, edit by sentence, post | An Anthropic account and key (you create it; it goes into Supabase's secrets, never the app) |
| 4 | **The meeting page and the link**, in the app and on the web: summary, details, "Show map", open in Maps or Waze, "I'm coming" (with the guidelines notice, and no phone numbers or links in names), report. The web is for the meeting page only: organisers sign in in the app (the web build's session isn't encrypted). The address becomes a map point on the server when the meeting is saved, and nothing on the page contacts the map service before "Show map" is tapped. To decide: also refuse social media usernames (@name) in guest names. The owner's design for the page (18 December, a screenshot of an event page in another app): the map with the meeting's marker at the top, in 3D, where that app has a photo; then the title, the place, who's coming, the details, and a bar at the bottom with the date and "I'm coming". Not answered yet, to confirm with him before this phase: until "Show map" is tapped the top shows a drawn map, not the real one (his choice of 17 December, so the map company hears nothing about a guest who doesn't tap); who's coming as their initials, since there are no photos; no heart to save a meeting | **The domain** (the trademark search first) |
| 5 | **The organiser's side**: my meetings, the guest list, notifications, cancel, turn the link off or replace it, automatic closing and deletion | |
| 6 | **Moderation**: the report queue and bans | |
| 7 | **Launch work**: Hebrew (right to left) and English, the app icon, the open-source licences screen, Google Play's closed test (12 testers for 14 days), the release check at zero | The lawyer's review, the Google Play account |

## Phase 2: accounts

**Signing up, in two steps.**

1. **Email, then a code, then the password.** The person types their email and a password: 6 or more
   characters, with a letter and a digit (checked by the app and by Supabase Auth). The email gets a
   6-digit code, valid 5 minutes (the owner's choice of 18 December; it was 10 characters, and 8 digits
   for 10 minutes). Only after the code does the app set the password, sign in with it,
   and end the code's session, so the phone only ever keeps a password session. Asking for the code
   first wipes any password someone else gave the same email in an unfinished sign-up, so nobody can
   sign up someone else's email first and keep the account once its owner confirms it. The app keeps
   the password in memory between the two screens, never in the screen's address (on the web, that
   would land in the browser's history). The app shows the same thing whether or not the email
   already has an account; an existing account gets a sign-in code instead, and typing it signs in
   with the password just chosen.
2. **Date of birth, display name, terms.** The database function `create_my_account` checks that the
   person is 16 or older, that they accepted the current terms version, and the name (1 to 40
   characters; no hidden or blank-looking characters, Unicode's non-characters among them; no accent
   or other combining mark at the start,
   and at most 4 in a row), then creates the account with its own timestamps. The date of birth is
   checked and never stored, and never sent to the login service. The app asks all of it on the first
   screen and checks it there too, so an under-16 sends nothing at all; if one reaches the database
   anyway, their sign-up is deleted at once, and the login service's audit log rows of what they did
   since their sign-up started within 10 minutes (a job every 5 minutes, which keeps only their random
   id and when they signed up until it runs; the request itself can't read the whole log in time); a
   row of what the service did to them with the secret key loses their email the following night. The
   age is the person's own statement, as in every app: nothing stops someone from signing up again
   with another date, so the app remembers a refusal on the phone, and the first screen then hides
   the ways to sign up.

A sign-up that never reaches step 2 can do nothing in Metz, and is deleted after a day (a nightly job).
If the app closes between the steps, signing in again asks for step 2. A session from an emailed code
alone never counts as signed in: if the app closed before the password was set, the app forgets that
session when it starts, and the person asks for a new code.

**Signing in, out, and forgetting the password.** Email and password. A forgotten password: the email
gets a code, the person types it with the new password, and the app sets it, signs in with it and ends
the code's session, as at sign-up; setting it ends the account's sessions everywhere else, and an email
tells the person their password was set. "Log out" ends every session of the account; without a
connection, it still logs out on the phone.

**Signing in with Google** (asked for by the owner; `supabase/migrations/20261217222600_google_sign_in.sql`,
56 tests), Android only for now (iOS isn't set up): Google's own button and sheet in the app; the ID
token goes to Supabase with a fresh random nonce. A new Google sign-in then goes through step 2 above, like an email sign-up. Triggers keep only
the email, whether it is verified and the Google account's number, in the identity and the user's data,
also when the person writes their own, and the name in the login service's copy of the sign-in
records (Supabase's own Auth logs, outside the database, keep it). The app refreshes the first session
at once, so the phone keeps no name or picture either; if that fails, it drops the session and Google's
copy. An account made with Google can't be given a password, so a stolen Google session can't add a way
in that outlives it. Supabase Auth adds a Google sign-in to an existing account with the same email,
silently and for good, when Google says the email is verified, and lets any session add a Google
account of its choice ("link_identity" on the ID-token sign-in, even with manual linking off). A
trigger (`check_added_sign_in_method`) allows nothing to be added to an account whose email is
confirmed but a Google account with that same email, verified, that Google runs (Gmail, or a Google
Workspace organisation, whose token carries "hd"); it refuses the rest (the app says to log in with
the password), including the email sign-in an email change would add to an account made with Google.
While nobody has confirmed the email, Supabase Auth's own rule applies: unconfirmed sign-in methods
are removed when a confirmed one is added. When a session adds one itself, Supabase Auth emails the
person (`identity_linked`). At log out and deletion on the phone,
when a Google sign-in fails, and when an under-16 is refused, the app asks Google to forget Metz's
access and clears Google's copy on the phone, by the Google account's number. While the phone remembers
a refusal, the app offers no Google sign-in, and if one still reaches "finish signing up", it sends the
refusal to the database at once (`refuseSignUp`). Deleting refreshes the session first, so the database
sees the sign-in that just happened. Two limits are written down: the trigger's list of keys has no
phone, and a provider turned on later would count as "oauth" for deleting (only Google is on).
An emailed code for an account made with Google signs nothing in: the app tells the person to use
Google. None of this is on the web.

**No network addresses in the database** (`20261217231700_no_addresses_in_login_records.sql`, 10
tests): the login service writes each session's network address and device type into `auth.sessions`
(updated at every refresh, and kept until the person logs out on that phone, logs out everywhere or
deletes the account), and the address of some actions into its audit log. It never reads them back.
Two triggers blank them before each row is saved; Supabase's own Auth logs still record each request's
address for the incident plan. Tried against the real login server: a sign-in and a refresh work, and
save neither.

**Deleting the account**, in the app: the person types their password again, or for an account made
with Google, signs in with the same Google account again. The database deletes only from a session
that still exists, and only within 5 minutes of signing in the way the account was made (its first
sign-in method): with the password for an account made with an email (even one that also signs in
with Google), with Google for an account made with Google, and then only if it still has only that
one Google account (whatever email Google now gives it), or every sign-in method it has is a Google
account with the account's own email, verified by Google (a Workspace account an admin re-created
still counts; a Google account with no email, or an unverified one, never does). Two methods of
different kinds made at the same moment, or one with no time, leave it unknown, and nothing deletes
the account in the app. So if the triggers that stop a stolen session adding a password or its own Google account
ever stopped running (a hosted project that refuses them, or a login service that adds sign-in
methods another way), what it added still couldn't delete the account. Deleting removes the
login, the account and everything that belongs to it at once. The login service's audit log keeps the
email: the nightly job (03:47 UTC) deletes the rows of what the person did, and makes the rows of what
the service did to them with the secret key lose the email, in two passes over the log (doing it in
the same call would read the whole log each time and could time out once it is large). The job for a
refused under-16 deletes only that person's rows since their sign-up started, so it can't be used to
wipe an account's records before the night. (Someone with a leaked secret key could sign in to an
unfinished sign-up and refuse it, and its records would go within minutes; it holds nothing in Metz,
and is deleted within a day anyway.) The two jobs take turns (a lock), so they never work on the same rows at once.

**What the database enforces** (`supabase/migrations/20261217184648_accounts.sql`, 121 tests): an
organiser reads only their own account and can change only its display name; nobody can add, delete or
backdate an account row directly; anon can do nothing; a session that has ended (logged out, or ended
by a password change) can't create or delete an account or change the display name, though its access
token works until it expires (up to an hour). Reading one's own account doesn't need a live session:
the row is the person's own, and the app needs it to tell an unfinished sign-up from a finished one.
Later phases' rules must require an account row and a live session for every change, and for reading
anything about other people, and must never trust a login's `user_metadata`: the person can write it
through Supabase Auth's API. The policies call `rls.session_is_live()`, in a schema the Data API
doesn't expose.

### Safety review (feature-safety, then three independent security reviews)

| Who | What they could try | What stops it |
|---|---|---|
| Someone under 16 | Sign up | A neutral date-of-birth question; checked in the app and again in the database; nothing sent if under 16, and a sign-up that reaches the database anyway is deleted at once, and the copy of its sign-in records in our database within 10 minutes (a record made with our own tools loses the email the following night). Signing up again with another date is possible, as in every app that asks for an age; the app will remember a refusal on the phone (with the screens) |
| An adult after a minor | Find or contact someone through accounts | Accounts show nothing to anyone else: no profiles, no search, no contact. Only the display name appears, on that organiser's meetings (phase 4) |
| A stalker | Learn someone's email or where they are | The email is never shown to anyone. No location at all |
| Someone who knows another person's email | Sign it up first with their own password, and keep the account once its owner confirms | Sign-up asks for a code first, which wipes any password already given to the email, and the owner's password is set only after their code. Tested against the local Supabase Auth in three orders, with the attacker trying to sign in hundreds of times while the owner confirmed: never in |
| A scammer or spammer | Mass sign-ups, or emails to people who didn't ask | A confirmed email before any account; Supabase Auth's limits per IP address (30 sign-ins or sign-ups and 30 code checks per 5 minutes; one email per address per minute) and per project. Not enough against many addresses at once: **a captcha before real sign-ups** (waiting on the owner) |
| Someone who started a sign-up or a reset with another person's email | Talk them into reading out the code | Every code email says, before the code, never to share it and that Metz never asks for it. Someone who reads it out anyway loses the account |
| Someone guessing codes | Take over an account with a password-reset code | 6-digit codes, valid 5 minutes (the owner's choice of 18 December, made knowing a code is about 100 times easier to guess than with the 8 digits before). Supabase Auth doesn't lock a code after wrong guesses; it limits each IP address to 30 checks per 5 minutes. Someone with about a thousand addresses could expect to guess a chosen account's reset code in a few hours, and the owner would get a reset email for every code. Supabase Auth counts every IPv6 address on its own, so if the hosted project lets IPv6 through, one server with a /64 range could do it in minutes. A guessed sign-up code also lets someone take a Gmail address's account before its owner first taps "Continue with Google" (Google is joined to the account, and the first person keeps the password): **left open by the owner's choice** (18 December). **Those limits were never exercised locally** (the local Auth server doesn't apply them); before launch, check on the hosted project that the 31st check from one client is refused, whatever address it claims and from many IPv6 addresses of one range: [risk assessment](../legal/risk-assessment.md) |
| Someone guessing emails | Find out whether an email has an account | The app shows the same thing either way. **Supabase Auth's own answers don't**: their details differ, so someone calling it directly can find out; and anyone with an account can ask the "change email" endpoint about any address, which no captcha or limit covers. Known and accepted: [risk assessment](../legal/risk-assessment.md) |
| Someone who stole a session | Delete the account, change the password, or the email | The phone only keeps password or Google sessions, and changing the password from one needs the current password (Supabase Auth); an account made with Google can't be given a password at all, and a session can't add its own Google account (database). Deleting needs the password, or Google, in the last 5 minutes and a live session (database). A session from an emailed code, which can set a new password without the current one, is replaced right after the code, and a leftover one is forgotten when the app starts. Changing the email (not in the app, but Supabase Auth's API allows it) needs a code from both the old and the new address, at most once a minute, and the old address is told; an account made with Google can't change it (database). Every password change is emailed |
| Someone with a Google token, or a Google account with someone else's email | Sign in to a Metz account that isn't theirs | Supabase checks the token's signature, that it was made for Metz's client ID, and the nonce the app sent; a Google account joins an existing Metz account only when it has the account's own email, Google says it is verified and runs the address (Gmail or Google Workspace), otherwise the database refuses it, even from a signed-in session. Supabase still accepts a token without any nonce, a token copied with its nonce works for about an hour, and a Workspace domain's owner controls its accounts: written in the risk assessment |
| Someone with an ended session | Rename the account in the hour its access token still works | The rename rule requires a live session (database) |
| Someone faking | The age record, the terms record, another person's account | Only the database writes those columns and timestamps; row level security limits each organiser to their own row |
| Someone choosing a deceptive name | A name that looks empty, hides characters, or stacks accents over other text | Hidden, blank-looking, default-ignorable and non-characters refused; no combining mark at the start, at most 4 in a row (database and app, checked character by character against each other). Names that imitate Metz or its staff ("Metz Support", also with look-alike letters): reserved in phase 6 |

**Not built in phase 2**, by choice: changing the email address in the app; a captcha (before real
sign-ups, with the hosted project); Supabase's leaked-password check (Pro plan only). Tried and
dropped: refusing email changes in the database. Supabase Auth sends its emails before it saves the
change, so the emails still went out, and without its once-a-minute limit.

**For phase 6 (moderation)**: deleting an account deletes the copy of its sign-in records in our
database (the email, what was done and when; network addresses are only in Supabase's own logs, since
`20261217231700_no_addresses_in_login_records.sql` blanks them in the database's copy and in the login
sessions) within a day, which could lose evidence the police may ask for; keep them for accounts that were
reported, as the law allows (an exception in the nightly clean-up; the 5-minute one only touches
refused under-16s, who never had an account). Reserve names that imitate Metz or its staff. Staff
logins have no account row: the nightly job deletes such logins after a day unless they are made an
exception, and `create_my_account` must refuse them (by a table of staff ids, not `app_metadata`,
which the secret key can change), or someone with a leaked key could sign in as one, refuse it as
under 16, and wipe its records within minutes. The record of what the secret key did directly (the
dashboard, scripts, later moderation tools) stays, and loses the email once the person is deleted; but
a sign-in or reset link made with the key, and a factor it deleted, are recorded under the person and
go with their records, so only Supabase's Auth logs show the key made them. If the key may have
leaked, export those logs and pause the clean-up jobs first
([incident plan](../legal/security-and-incidents.md)). Never "soft delete" a login (Supabase's option
that keeps the row): the clean-up jobs would treat the person as still there, and keep their records
and account.

## Phase 3: create (with the main screen's meetings)

Started 18 December with the owner's decisions ([decisions.md](decisions.md)): Claude Haiku 5.5,
Google's Geocoding for map points, daily limits of 10 AI uses, 5 new meetings and 20 address look-ups,
and the main screen's sentence box, next meeting card, Upcoming and Past tabs, and pins.

**Data.** `public.meetings`: the organiser (deleted with the account), title, start (a time and the
place's time zone), place name, address, description, notes, the AI's summary, a random 24-character
link id (used from phase 4), and a map point. The organiser reads only their own meetings; nobody else
reads any (guests come in phase 4). Nothing is written directly: `save_meeting()` (new or changed;
needs an account on the current terms and a live session; 5 new a day) and `delete_meeting()`. The map
point is written only by the server, from Google, through a function only the service role may call,
and only while the address is still the one Google was asked about; a changed address clears it, and
it is cleared 30 days after it was found (Google's limit on keeping coordinates), then found again.
Limit counters per account and day, deleted after 7 days. A job every hour deletes meetings 30 days
after they start.

**Server functions** (Supabase Edge Functions; the keys live only in their secrets):
- `meeting-ai`: the sentence, and the current details when editing by sentence, go to Claude Haiku 5.5,
  which must answer in a fixed form; the answer is checked again before it is returned. The database
  checks the account and counts the use first. The sentence isn't stored or logged. The AI has no tools
  and sees nothing else, and it leaves the form empty for an obviously illegal request.
- `find-place` (since 18 December, in place of `locate-meeting`): counts the look-up as the caller,
  then asks Google for an address's point, or for a tapped point's address, and answers it to the app,
  which sends the point with the meeting through `save_meeting` (the database checks it). No service
  role.

**In the app.** New meeting: one sentence, then the filled-in form to check and fix (every field by
hand, or another sentence), then Post. Typing the details by hand sends nothing to the AI. Since 18 December:
a kind of meeting (eight, with an emoji), one summary for guests that can be edited (marked "Written by
AI" until it is), the day as Day, Month and Time with Today, Tomorrow and the weekend, and on Android a
small map that sets the place, and follows the address. The main screen:
a sentence box with idea chips (it opens New meeting with the sentence, kept in memory, never in the
address), the next meeting, Upcoming and Past, and the meetings' pins on a soft pastel map (the map
was taken off the main screen on 18 December, the owner's ask; the same day Upcoming and Past moved to
"All meetings", and "Ideas for you" from the organiser's interests took their place; since 19 December
each idea has its details: people, cost, time, what to bring and the kind of place).

**Not in phase 3:** the link and the meeting page (phase 4), guests and their count, cancelling and
turning the link off (phase 5).

## Worldwide: what it adds

Launching everywhere at once means more rules from day one: an EU representative and a UK
representative (paid services), the GDPR and the UK's children's code, the EU's online services rules,
translations of the public pages, and more for the lawyer to check. Google Play also lets you pick
countries one by one, so starting with fewer countries stays possible later.

## For the lawyer

- Guests' names visible to everyone with the link, when a guest may be a child.
- Organisers aged 16-17: what Israeli law needs from them (the Capacity Law) and in other countries.
- Anthropic's terms: whether it keeps or trains on what we send, its data processing agreement, and its
  rules for apps with users under 18.
- Telling people that the summary was written by AI.
