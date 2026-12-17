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
| Which account creation methods does your app support? | Username and password (email address and password) |
| Delete account URL | [[ACCOUNT_DELETION_URL]] (the web page made from [`account-deletion.md`](account-deletion.md)) |
| Do you provide a way for users to request that some or all of their data is deleted, without deleting their account? | Yes: users delete their meetings and messages in the app, and can ask by email for the rest |
| Independent security review | No |

**Collected** means the data leaves the phone. **Shared** means it goes to a third party; Supabase
processes data on our behalf, so it is not sharing.

## Data types

| Our category | Play data type | Collected | Shared | Required or optional | Purposes |
|---|---|---|---|---|---|
| Email address | Personal info → Email address | Yes | No | Required | Account management, App functionality |
| Account ID | Personal info → User IDs | Yes | No | Required | App functionality, Account management |
| Date of birth | Personal info → Other info | Yes | No | Required | App functionality, Fraud prevention, security, and compliance |
| Display name | Personal info → Name | Yes | No | Required | App functionality |
| Approximate location | Location → Approximate location | Yes | No | Optional | App functionality |
| Meetings you create | App activity → Other user-generated content | Yes | No | Optional | App functionality |
| Meetings you join | App activity → App interactions | Yes | No | Optional | App functionality |
| Show-up record | App activity → App interactions | Yes | No | Optional | App functionality |
| Messages in meeting discussions | Messages → Other in-app messages | Yes | No | Optional | App functionality |
| Reports, blocks and moderation decisions | App activity → Other user-generated content | Yes | No | Optional | Fraud prevention, security, and compliance |
| Terms you accepted | App activity → Other actions | Yes | No | Required | Fraud prevention, security, and compliance |
| Technical logs | App info and performance → Diagnostics | Yes | No | Required | Fraud prevention, security, and compliance |

## Not declared, and why

| Our category | Why it is not on the form |
|---|---|
| Password | Sent only to sign in and stored only as a one-way hash. Google's list has no password type (to confirm before submitting) |
| Login session on your phone | Never leaves the phone, so it is not "collected" |
| Emails you send us | Sent by the user's own email app, not collected by Metz |

## Before submitting

- Every `planned` category in the inventory is either built or removed from this page.
- Run `npx expo config --type introspect` and check that the final Android permissions match the
  inventory. A permission with no matching data type here is a mistake.
- Add any SDK that sends data (for example push notifications, which add a Firebase installation ID:
  Device or other IDs) to the inventory first, then here.
