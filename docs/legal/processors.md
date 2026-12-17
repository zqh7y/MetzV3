# Who handles Metz data

> **Draft.** Internal. Every company that receives users' personal data, or could, is listed here and in
> [`data-inventory.json`](data-inventory.json) before it is used. A new one is added in the same change as
> the code, with the privacy policy and the Data safety answers updated too.

**Last updated:** 2026-12-17

## Companies that receive users' data

| Company | Status | What it gets | Role | Agreement | Where | Before launch |
|---|---|---|---|---|---|---|
| **Supabase** (Supabase, Inc.) | Planned | Everything Metz stores: accounts, meetings, messages, reports, request logs | Processor | Data processing addendum, part of its terms, with the EU standard contractual clauses. A countersigned copy can be requested in the dashboard | [[SUPABASE_REGION]] (an EU region, such as Frankfurt, is recommended); subprocessors such as AWS in other countries | Choose the region; get the countersigned DPA; check its subprocessor list (it gives 30 days' notice of changes) |
| **Google (Gmail)** | Live | Emails people send to the contact address | Email provider, under its own terms | None: a consumer account has no data processing agreement | Google's data centres | Move to a business mailbox with a data processing agreement (for example Google Workspace) |

## Needed before launch, not chosen yet

| What | Why |
|---|---|
| An email-sending service for sign-up confirmation and password emails | Supabase's built-in email service is for testing only. It becomes a processor: it receives users' email addresses |

## Tools that don't receive users' data

| Company | What it does | Why it's not a processor |
|---|---|---|
| **GitHub** | Holds the code and runs the checks | Holds no users' data. The repository is private and contains no secrets or personal data |
| **Expo (EAS)** | Builds the app | Build only. **It becomes a processor** if EAS Update or Expo push notifications are added: then it receives an install ID, IP address and push tokens, and goes in the table above |
| **Google Play** | Distributes the app | Google is its own controller for Play data; Metz receives no personal data from it |

## Possible later

| Company | When | What changes |
|---|---|---|
| Firebase Cloud Messaging (Google) | If push notifications are added | Processor; declare "Device or other IDs" on the Data safety form |
| A crash reporter | If added | Processor; must be configured to collect no personal data; declare "Crash logs" |
| Hosting for the legal pages | Before launch | Must not log more than needed; no analytics |
