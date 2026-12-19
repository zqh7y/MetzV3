# Google Play Data safety answers

> **Draft.** The answers to give in Play Console → App content → Data safety, taken from
> [`data-inventory.json`](data-inventory.json). A test fails if a category is missing here. Check Google's
> current definitions before submitting: the form changes. Answers must match what the released app
> really does, including every package in it.

**Last updated:** 2026-12-19

## Overview questions

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | Yes |
| Is all of the user data collected by your app encrypted in transit? | Yes (HTTPS only) |
| Which account creation methods does your app support? | Username and password (email address and password), and OAuth (Sign in with Google) |
| Delete account URL | [[ACCOUNT_DELETION_URL]] (the web page made from [`account-deletion.md`](account-deletion.md)) |
| Do you provide a way for users to request that some or all of their data is deleted, without deleting their account? | Yes: organisers delete meetings in the app, guests take their names back on the meeting's page, and anyone can ask by email for the rest |
| Independent security review | No |

**Collected** means the data leaves the phone. **Shared** means it goes to a third party. The companies
that process data on our behalf (Supabase, Anthropic, Expo, Firebase, the web and email services)
are not sharing. Signing in with Google is started by the person, so what Google sends Metz then is not
sharing either. Showing a meeting to the people who have its link is what the user asked for. **Google
Maps is a separate controller** (Google's Controller-Controller Data Protection Terms), so what Google's
map component sends Google from New meeting and Edit meeting is declared as shared. Google's own disclosure page for
the Maps SDK for Android lists what it sends and leaves the Play answers to the developer: check it again
before submitting. A meeting's place reaches Google from phase 3: Metz's server sends an address (typed, or filled in by the AI), alone, to Google's
Geocoding API to find its map point, or a point the organiser tapped, alone, to find its address, so
"Meeting place" is answered as shared. The technical logs reach
Google only from phase 4, when a guest taps "Show map": check their "Shared" answer again then.

## Data types

| Our category | Play data type | Collected | Shared | Required or optional | Purposes |
|---|---|---|---|---|---|
| Email address | Personal info → Email address | Yes | No | Required | Account management, App functionality |
| Account ID | Personal info → User IDs | Yes | No | Required | App functionality, Account management |
| Google account ID | Personal info → User IDs | Yes | No | Optional | Account management, App functionality |
| Age check | Personal info → Other info (not processed ephemerally: the date of birth is discarded, but the result of the check is stored) | Yes | No | Required | Fraud prevention, security, and compliance |
| Terms you accepted | App activity → Other actions | Yes | No | Required | Fraud prevention, security, and compliance |
| Display name | Personal info → Name | Yes | No | Required | App functionality |
| Your interests | Personal info → Other info (chosen from a fixed list, never typed; the other candidate is App activity → Other actions: to confirm) | Yes | No | Optional | App functionality, Personalization |
| Sentences you write for the AI | App activity → Other user-generated content | Yes | No | Optional | App functionality |
| Meeting details | App activity → Other user-generated content | Yes | No | Optional | App functionality |
| Meeting place | App activity → Other user-generated content | Yes | Yes | Optional | App functionality |
| Guest names | Personal info → Name | Yes | No | Optional | App functionality |
| Notification address | Device or other IDs → Device or other IDs | Yes | No | Optional | App functionality |
| Reports and moderation decisions | App activity → Other user-generated content (a reporter's optional email address: see Email address below) | Yes | No | Optional | Fraud prevention, security, and compliance |
| Ban records | Personal info → Email address (a scrambled copy) | Yes | No | Required | Fraud prevention, security, and compliance |
| Limit counters | App activity → App interactions | Yes | No | Required | Fraud prevention, security, and compliance |
| Maps in the app | Device or other IDs, App interactions, Crash logs, Diagnostics (what Google's map component sends Google: a random identifier it makes, how the map is moved and zoomed, crash reports and device details, with the IP address) | Yes | Yes | Required | App functionality, Analytics |
| Technical logs | App info and performance → Diagnostics | Yes | No | Required | Fraud prevention, security, and compliance |

## What to enter in Play Console, by data type

Play Console takes one answer per data type, so categories that share a type are combined here.

| Play data type | Our categories | Collected | Shared | Processed ephemerally | Required or optional | Purposes |
|---|---|---|---|---|---|---|
| Personal info → Email address | Email address, Ban records, and a reporter's optional email address (in Reports and moderation decisions) | Yes | No | No | Required | Account management, App functionality, Fraud prevention, security, and compliance |
| Personal info → User IDs | Account ID, Google account ID | Yes | No | No | Required (every account has an Account ID) | App functionality, Account management |
| Personal info → Name | Display name, Guest names | Yes | No | No | Required (organisers must give a display name) | App functionality |
| Personal info → Other info | Age check, Your interests | Yes | No | No (the result of the age check is stored) | Required (the age check) | Fraud prevention, security, and compliance, App functionality, Personalization |
| App activity → Other user-generated content | Sentences you write for the AI, Meeting details, Meeting place, Reports and moderation decisions | Yes | Yes (Meeting place: its address, typed or filled in by the AI, goes to Google to find its map point, and a point tapped on the map goes to Google to find its address) | No | Optional | App functionality, Fraud prevention, security, and compliance |
| App activity → Other actions | Terms you accepted | Yes | No | No | Required | Fraud prevention, security, and compliance |
| App activity → App interactions | Limit counters, Maps in the app | Yes | Yes (the map's, to Google) | No | Required | Fraud prevention, security, and compliance, App functionality, Analytics |
| App info and performance → Crash logs | Maps in the app | Yes | Yes (to Google) | No | Required | App functionality, Analytics |
| App info and performance → Diagnostics | Technical logs, Maps in the app | Yes | Yes (the map's, to Google) | No | Required | Fraud prevention, security, and compliance, App functionality, Analytics |
| Device or other IDs → Device or other IDs | Notification address, Maps in the app | Yes | Yes (the map's, to Google) | No | Required (the map's identifier, on Android) | App functionality, Analytics |

## Not declared, and why

| Our category | Why it is not on the form |
|---|---|
| Password | Sent only to sign in and stored only as a one-way hash. Google's list has no password type (to confirm before submitting) |
| Login session on your phone | Never leaves the phone, so it is not "collected" |
| Google sign-in data on your phone | Kept on the phone by Google's sign-in component and never sent to Metz from there, so it is not "collected". What Metz does receive from Google is the Google account ID above |
| Emails you send us | Sent by the user's own email app, not collected by Metz |

## Not collected at all

Location (the app has no location permission, and Google's map in it has "My location" off: the meeting
place is typed or tapped on the map by the organiser, and the map in New meeting and Edit meeting starts on the meeting's own place, or on the country of the phone's region setting), photos and
videos, audio, contacts, calendar, messages, health, financial info, web browsing, installed apps.

One to confirm before submitting: Google Play says approximate location inferred from a network (IP)
address must be declared. Metz never infers one, and Google's own disclosure for the Maps SDK for Android
doesn't list location, but Google says it can estimate a rough area from the network address the map sends
it. Whether "Approximate location" (collected and shared, for Google's map) belongs here is an open question
for the lawyer (`toConfirm` in the inventory). Until then the answer stays "not collected".

## Before submitting

- Every `planned` category in the inventory is either built or removed from this page.
- Run `node scripts/release-check.mjs --permissions-only` and check the permissions of a real build. A
  permission with no matching data type here is a mistake.
- On Android the notification address stands for a Firebase token tied to a Firebase installation ID:
  check that "Device or other IDs" covers it once the notification package is in.
- The open questions about data types in the inventory's `toConfirm` (the meeting place when it is a home
  address, IP addresses in logs and limit counters) are answered.
