# Plan for the first version

**Status: accepted; phase 1 is done. Nothing in the app is built yet.** Written 2026-12-17 from the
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

**Rules every part must keep:** a report button wherever a meeting appears (app and web); terms
accepted before posting; minimum data; private meetings private by the database (an unguessable link and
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
| AI model | To decide in phase 3, by testing real Hebrew and English sentences: **Claude Opus 5.5** (best, about 2-4 US cents a meeting) or **Claude Haiku 5.5** (about 40 times cheaper by list price) | Your cost decision. List prices from Nov 2026, rough guesses before any test | |
| Address to map point, and the map | To decide in phase 4. Leaning to **Google Maps Platform**: best address data in Israel | The page shows the address and a "Show map" button (owner's choice): the map company hears nothing about a guest until they tap it | Mapbox, providers built on OpenStreetMap |
| Notifications | **Expo push notifications**, which use Google's Firebase on Android | Expo's own service, works with what we have | Firebase directly, OneSignal |
| Meeting page on the web, and the link | **The same Expo Router screens, exported for the web**, hosted on our own domain. Android App Links open the app when it's installed | One screen for app and web | A separate website |
| Emails for sign-up | To decide before phase 2 | Supabase's built-in one is for testing only | |

Every one of these receives some data, so each goes into the data inventory and the privacy policy
before it's built (`privacy-sync` skill), and the owner hears about it first.

## Phases

Each phase ends with every check in the definition of done, an independent review where security is
involved, and a push. The owner says go for each.

| # | Phase | Needs first |
|---|---|---|
| 1 | **Legal and data first**: rewrite the legal drafts and the data inventory for this concept (16+, link-only meetings, guests, the AI, notifications, worldwide), and the risk assessment | Your OK on this plan |
| 2 | **Accounts**: sign up, log in, email confirmation, 16+ check, terms, log out, delete account | An email-sending service |
| 3 | **Create**: one sentence to a filled-in meeting, check and fix, edit by sentence, post | An Anthropic account and key (you create it; it goes into Supabase's secrets, never the app) |
| 4 | **The meeting page and the link**, in the app and on the web: summary, details, "Show map", open in Maps or Waze, "I'm coming" (with the guidelines notice, and no phone numbers or links in names), report. The web is for the meeting page only: organisers sign in in the app (the web build's session isn't encrypted). The address becomes a map point on the server when the meeting is saved, and nothing on the page contacts the map service before "Show map" is tapped. To decide: also refuse social media usernames (@name) in guest names | **The domain** (the trademark search first) |
| 5 | **The organiser's side**: my meetings, the guest list, notifications, cancel, turn the link off or replace it, automatic closing and deletion | |
| 6 | **Moderation**: the report queue and bans | |
| 7 | **Launch work**: Hebrew (right to left) and English, the app icon, the open-source licences screen, Google Play's closed test (12 testers for 14 days), the release check at zero | The lawyer's review, the Google Play account |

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
