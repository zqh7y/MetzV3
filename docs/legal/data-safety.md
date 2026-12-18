# Google Play Data safety answers

> **Draft.** The answers to give in Play Console → App content → Data safety, taken from
> [`data-inventory.json`](data-inventory.json). A test fails if a category is missing here. Check Google's
> current definitions before submitting: the form changes. Answers must match what the released app
> really does, including every package in it.

**Last updated:** 2026-12-17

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
that process data on our behalf (Supabase, Anthropic, Expo, Firebase, the map, web and email services)
are not sharing. Signing in with Google is started by the person, so what Google sends Metz then is not
sharing either. Showing a meeting to the people who have its link is what the user asked for. If the
map service chosen acts as a separate controller rather than for us, the "Shared" answers for the meeting
place and technical logs need checking again.

## Data types

| Our category | Play data type | Collected | Shared | Required or optional | Purposes |
|---|---|---|---|---|---|
| Email address | Personal info → Email address | Yes | No | Required | Account management, App functionality |
| Account ID | Personal info → User IDs | Yes | No | Required | App functionality, Account management |
| Google account ID | Personal info → User IDs | Yes | No | Optional | Account management, App functionality |
| Age check | Personal info → Other info (not processed ephemerally: the date of birth is discarded, but the result of the check is stored) | Yes | No | Required | Fraud prevention, security, and compliance |
| Terms you accepted | App activity → Other actions | Yes | No | Required | Fraud prevention, security, and compliance |
| Display name | Personal info → Name | Yes | No | Required | App functionality |
| Sentences you write for the AI | App activity → Other user-generated content | Yes | No | Optional | App functionality |
| Meeting details | App activity → Other user-generated content | Yes | No | Optional | App functionality |
| Meeting place | App activity → Other user-generated content | Yes | No | Optional | App functionality |
| Guest names | Personal info → Name | Yes | No | Optional | App functionality |
| Notification address | Device or other IDs → Device or other IDs | Yes | No | Optional | App functionality |
| Reports and moderation decisions | App activity → Other user-generated content (a reporter's optional email address: see Email address below) | Yes | No | Optional | Fraud prevention, security, and compliance |
| Ban records | Personal info → Email address (a scrambled copy) | Yes | No | Required | Fraud prevention, security, and compliance |
| Limit counters | App activity → App interactions | Yes | No | Required | Fraud prevention, security, and compliance |
| Technical logs | App info and performance → Diagnostics | Yes | No | Required | Fraud prevention, security, and compliance |

## What to enter in Play Console, by data type

Play Console takes one answer per data type, so categories that share a type are combined here.

| Play data type | Our categories | Collected | Shared | Processed ephemerally | Required or optional | Purposes |
|---|---|---|---|---|---|---|
| Personal info → Email address | Email address, Ban records, and a reporter's optional email address (in Reports and moderation decisions) | Yes | No | No | Required | Account management, App functionality, Fraud prevention, security, and compliance |
| Personal info → User IDs | Account ID, Google account ID | Yes | No | No | Required (every account has an Account ID) | App functionality, Account management |
| Personal info → Name | Display name, Guest names | Yes | No | No | Required (organisers must give a display name) | App functionality |
| Personal info → Other info | Age check | Yes | No | No (the result is stored) | Required | Fraud prevention, security, and compliance |
| App activity → Other user-generated content | Sentences you write for the AI, Meeting details, Meeting place, Reports and moderation decisions | Yes | No | No | Optional | App functionality, Fraud prevention, security, and compliance |
| App activity → Other actions | Terms you accepted | Yes | No | No | Required | Fraud prevention, security, and compliance |
| App activity → App interactions | Limit counters | Yes | No | No | Required | Fraud prevention, security, and compliance |
| App info and performance → Diagnostics | Technical logs | Yes | No | No | Required | Fraud prevention, security, and compliance |
| Device or other IDs → Device or other IDs | Notification address | Yes | No | No | Optional | App functionality |

## Not declared, and why

| Our category | Why it is not on the form |
|---|---|
| Password | Sent only to sign in and stored only as a one-way hash. Google's list has no password type (to confirm before submitting) |
| Login session on your phone | Never leaves the phone, so it is not "collected" |
| Google sign-in data on your phone | Kept on the phone by Google's sign-in component and never sent to Metz from there, so it is not "collected". What Metz does receive from Google is the Google account ID above |
| Emails you send us | Sent by the user's own email app, not collected by Metz |

## Not collected at all

Location (the app has no location permission: the meeting place is typed by the organiser), photos and
videos, audio, contacts, calendar, messages, health, financial info, web browsing, installed apps.

## Before submitting

- Every `planned` category in the inventory is either built or removed from this page.
- Run `node scripts/release-check.mjs --permissions-only` and check the permissions of a real build. A
  permission with no matching data type here is a mistake.
- On Android the notification address stands for a Firebase token tied to a Firebase installation ID:
  check that "Device or other IDs" covers it once the notification package is in.
- The open questions about data types in the inventory's `toConfirm` (the meeting place when it is a home
  address, IP addresses in logs and limit counters) are answered.
