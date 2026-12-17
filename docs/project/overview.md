# Metz: what it is

## In one line

**One sentence in, one link out**: everything about a meeting, organised in a single link.

## The idea

People ask the same questions before every meetup: where exactly, what time, what to bring. Metz answers
them before anyone asks.

1. **The organiser writes one sentence**, for example: *"meeting with friends at Sokolov 80, Holon at
   19:30, bring 50 shekels for the shopping, don't bring other friends"*.
2. **The AI fills in everything**: title, date, time, place, a clear description, the notes (what to
   bring, the rules), and a short summary for guests. The organiser checks it, fixes anything by hand or
   with another sentence ("move it to 20:00"), and posts. Organisers who'd rather not use the AI type the
   details themselves.
3. **The organiser gets a link** and shares it anywhere: WhatsApp, Instagram, any app.
4. **Whoever has the link sees everything**, in the app or in any browser: the summary, the details, the
   address with a "Show map" button, buttons to open the place in Google Maps or Waze, and who's coming.
5. **Guests tap "I'm coming"** with a name, no account needed. The organiser gets a notification.

The app is minimal: no useless information, AI at every step (never required). There is no searching for meetings:
without the link, nobody sees a meeting.

The full first-version plan, with what's built in which order: [plan-v1.md](plan-v1.md).

## Who it's for

- Anyone organising a meetup with people they know: friends, a class, a team, a family.
- **Organisers are 16 or older** (they have an account). Guests need no account.
- **Launch: Israel and worldwide, in Hebrew and English.**

## The safety model

- **Link-only.** Meetings can't be found or browsed; the link is long and random, and the organiser can
  turn it off or replace it. The page closes a day after the meeting; everything is deleted 30 days after.
- **No messaging between people**: no chat, no messages, no profiles to browse, and guest names that look
  like a phone number or a link are refused.
- **Minimum data.** The app never asks where anyone is: the only place stored is the meeting's, typed by
  the organiser. Text only, no photos.
- **The database enforces the rules.** Row level security decides who sees and changes each row; counts
  and statuses are written only by database functions; the app is never trusted.
- **The AI only fills in a form.** It has no tools and sees nothing else; the organiser checks every
  field before posting.
- **Report everything**, from the app and the web page, to a queue that a person works through.

## Where it came from

| Year | Version | What it was |
|---|---|---|
| 2023 | GetTogetherGo, MeetingsApp | First tries: a map of meetups, sample data, local accounts |
| 2024 | Metz | A night-mode map, your location, creating a meeting |
| 2026 | Metz V2 | Find meetings nearby on a map, join, trust tiers, moderation. Flask API, PostgreSQL, Firebase login. Not published |
| Dec 2026 | **Metz V3** (this repository) | A new concept: one sentence in, one link out. Rebuilt on Expo and Supabase, security first |

## What V3 does differently from V2

| V2 | V3 |
|---|---|
| Find strangers' meetings nearby on a map | No finding: meetings are shared by link with people the organiser chooses |
| Fill in a form | Write one sentence; the AI fills in the form |
| Everyone needs an account | Only organisers; guests just open the link |
| The app knew where you were | The app never asks for your location |
| A Flask server we wrote and secured ourselves | Supabase: no server to run; the database itself enforces access |
| Firebase login plus our own tokens | Supabase Auth, tied to the database's access rules |
| No email confirmation | Email confirmation on, strong passwords, rate limits |
| Session tokens stored unencrypted on the phone | Session encrypted on the phone, key in the Keychain or Keystore |
| Checked by hand | Every push checked: types, lint, tests, database security, secret scan |
| Privacy policy written at the end | Legal documents live in the repository and a test keeps them matched to the code |

The V2 code is in the owner's `MetzV2` repository: a reference for ideas only. Nothing is copied
from it without being rewritten to V3's rules.
