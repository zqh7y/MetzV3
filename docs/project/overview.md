# Metz: what it is

> **The concept is being rewritten.** The owner is writing the new Metz V3 concept. Until it arrives,
> this page describes the idea as it stood in Metz V2, the starting point. When the new concept is in,
> rewrite this page from it and log the change in [decisions.md](decisions.md).

## In one line

An app for meeting people near you, in real life.

## The idea, as it stood in V2

- Someone posts a plan: a run on the beach, a board games night, a study session. It shows up on a
  map, and people nearby say they're coming.
- **Plans built to happen.** A meeting can need a minimum number of people by a deadline. It moves from
  *open* to *gathering* to *confirmed* as people commit. A full meeting has a waitlist.
- **A discussion on every meeting**, for "where exactly?" and "running late".
- **Trust earned by showing up.** After a meeting, people say whether they went. Account tiers
  (Newcomer, Regular, Reliable) come from attending, show-up rate and account age, never from
  posting, which can be farmed. Trusted and Moderator are given by hand.
- **Private meetings** stay off the map and every list, and open only from an unguessable link.
- **A share page** for every meeting, so someone without the app can see it.
- **Moderation**: meetings from new organisers are reviewed first; everything can be reported; bans.

## Who it's for

- People who want to do things with others nearby, starting in Israel. Which countries at launch is
  not decided yet.
- **Minimum age: 13**, the owner's decision (see [decisions.md](decisions.md)). Teens and adults meeting
  strangers in person is the biggest risk in this app. Teen protections must be designed with the
  concept, before any feature that lets people find or contact each other.

## The safety model

Strangers meet in person, so safety is part of every feature, not a later pass:

- **The database enforces the rules.** Row level security decides who sees and changes each row. The
  app is never trusted: anything that must not be faked (attendance, trust tier, moderation) is written
  only by database functions.
- **Minimum data.** Store where a meeting is, never a history of where a person is. Approximate location
  wherever it's enough.
- **Report and block everything**, from inside the app. Reports go to a queue that a person works
  through. Blocked users can't see or contact each other.
- **Trust comes from behaviour** (showing up), not from activity.
- **Teens get stronger protections** than adults. Until the concept decides otherwise, the legal drafts
  keep teens (13-17) and adults fully apart: separate meetings and profiles, no private messages for
  teens ([child safety standards](../legal/child-safety-standards.md)). Checked against the law and
  Google Play's rules with the concept.

## Where it came from

| Year | Version | What it was |
|---|---|---|
| 2023 | GetTogetherGo, MeetingsApp | First tries: a map of meetups, sample data, local accounts |
| 2024 | Metz | A night-mode map, your location, creating a meeting |
| 2026 | Metz V2 | Flask API, PostgreSQL, Firebase login, moderation, a second app for organisers. Not published |
| Dec 2026 | **Metz V3** (this repository) | Rebuilt on Expo and Supabase, security first |

## What V3 does differently from V2

| V2 | V3 |
|---|---|
| A Flask server we wrote and secured ourselves, on Render | Supabase: no server to run; the database itself enforces access |
| The whole database held in memory and rewritten on every request | Normal database writes |
| Firebase login plus our own tokens | Supabase Auth, tied to the database's access rules |
| No email confirmation (anyone could take an address) | Email confirmation on, strong passwords, rate limits |
| Session tokens stored unencrypted on the phone (AsyncStorage) | Session encrypted on the phone, key in the Keychain or Keystore |
| Checked by hand | Every push checked: types, lint, tests, database security, secret scan |
| Privacy policy written at the end | Legal documents live in the repository and a test keeps them matched to the code |

The V2 code is in the owner's `MetzV2` repository: a reference for ideas only. Nothing is copied
from it without being rewritten to V3's rules.
