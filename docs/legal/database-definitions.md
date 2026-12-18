# Metz database definitions and record of processing

> **Draft.** Not reviewed by a lawyer. Internal document, not published. It serves as the database
> definitions document required by Israel's Privacy Protection (Data Security) Regulations 2017,
> regulation 2, and as the record of processing under GDPR Art. 30 if Metz is offered in the EU.
> The detail for each kind of data is in [`data-inventory.json`](data-inventory.json), which is part of
> this document. **Review it every year by 31 December**, and whenever what Metz collects changes.

**Last updated:** 2026-12-18 · **Status:** the database is planned (no app tables yet) and not in use. No personal data is held.

## The database

| | |
|---|---|
| Name | Metz users database |
| Controller | Artem Scherban, an individual, Israel, ytevil68@gmail.com |
| Responsible for security | Artem Scherban |
| Data protection officer | None. Not required at launch as far as is known; check again at each review |
| Representatives | EU: [[EU_REPRESENTATIVE]]. UK: [[UK_REPRESENTATIVE]] (Metz is offered worldwide) |
| Where it is hosted | Supabase, region [[SUPABASE_REGION]] |
| Who has access | Artem Scherban only, who is also the only moderator. Nobody else has access to the database, the Supabase dashboard or the backups |

## Purposes

To run Metz, which turns an organiser's sentence into one link with everything about a meeting:
organisers' accounts, filling in meetings with AI, showing a meeting to the people who have its link,
guests saying they're coming, notifying organisers, keeping people safe (reports, moderation, the age
check), security, and answering people. The purpose of each kind of data is in the inventory. Data is
not used for advertising, sold, or used for any other purpose.

## Whose data

- Organisers, aged 16 and over, including minors aged 16 and 17
- Guests, who have no account and whose age is unknown: they may be children
- People who write to us or report a meeting (organisers, guests, parents and guardians, the authorities)

## Kinds of data

Every category, with its purpose, legal basis, who sees it and how long it is kept, is in the inventory's
`categories`. Data of special sensitivity under Israel's law (Amendment 13), and special-category data
under the GDPR, is not collected on purpose. A meeting's details, or a guest's name on a meeting's page,
can still reveal it (a religious event, a support group). Organisers are told that everyone with the link
sees the page; the page closes a day after the meeting and is deleted 30 days after.

## Recipients and transfers abroad

| Processor | What it does | Agreement | Where |
|---|---|---|---|
| Supabase, Inc. | Database and login | Data processing addendum with the EU standard contractual clauses, part of its terms | [[SUPABASE_REGION]]; its subprocessors (for example in the United States) under the same clauses |
| Anthropic, PBC | AI that fills in, changes and summarises meetings | Commercial terms and data processing addendum (to confirm before use) | United States (to confirm) |
| 650 Industries, Inc. (Expo) | Passes notifications to organisers' phones | To confirm before use | United States (to confirm) |
| Google LLC (Firebase Cloud Messaging) | Delivers notifications to Android phones | To confirm before use | Google's data centres |
| Google LLC (Google Maps Platform) | The maps on the app's main screen and in New meeting; address to map point and a tapped point to its address (phase 3); from phase 4, the map on meeting pages. A separate controller, not a processor (Google's Controller-Controller Data Protection Terms) | Google Maps Platform Terms of Service | Google's data centres, in the United States and other countries |
| [[WEB_HOST]] | Serves the meeting pages and the legal pages | To choose in phase 4 | [[WEB_HOST_REGION]] |
| [[EMAIL_SERVICE]] | Sign-up and password emails | To choose before phase 2 | [[EMAIL_SERVICE_REGION]] |
| Google (Gmail) | Receives emails sent to the contact address | None: a consumer account. Move to a business mailbox with an agreement before launch | Google's data centres |

Google LLC, for organisers who choose "Sign in with Google", is not a processor: it confirms who they
are under its own terms, as a separate controller, and sends Metz their email, whether it is verified
and their Google account's number (the database keeps nothing else it sends; Supabase's own Auth
logs, outside the database, keep the name Google sends for as long as they keep logs). It is in
[`processors.md`](processors.md) with the companies that receive data.

Regulation 15 requires a written agreement with every processor that has access to the data, an
assessment of its risks before using it, and checking on it. The full list is in [`processors.md`](processors.md).
Whether Israel's regulations on transferring data abroad need anything beyond each company's agreement
is to be confirmed with the lawyer.

## Main risks

See the [risk assessment](risk-assessment.md): mainly forwarded links (a meeting's place, time and
guests seen by strangers), guests who may be children, and the AI getting details wrong.

## Security level

| Level (Data Security Regulations) | Applies while | Then |
|---|---|---|
| Database managed by an individual | Fewer than 10,000 people, and at most 2 other people with access | This document (reg. 2), and the regulations listed for this level |
| Basic or above | 10,000 people or more, or more people with access | A written security procedure (reg. 4), a systems inventory (reg. 5), access control (reg. 8), an outsourcing agreement (reg. 15) and the rest of that level |
| Medium or high | Sensitive data with more people with access, or 100,000 people or more | Logging kept 24 months, two-factor access, audits; plan for high at 100,000 people |

Check the level at every review, and before adding anyone's access.

## Security measures

- Encrypted in transit (HTTPS) and at rest (Supabase, AES-256)
- Row level security on every table; nothing is accessible by default; database tests prove it
- The app holds only the public (publishable) key; secret keys live only in Supabase
- The login session is encrypted on the phone (AES-256-GCM, key in the Keystore or Keychain)
- The database keeps no network address or type of device for sign-ins: triggers blank them in the
  login service's sessions and its copy of the sign-in records
- Two-factor sign-in on the Supabase and GitHub accounts ([[CONFIRM_2FA_ENABLED]])
- Incidents are handled and recorded as in [`security-and-incidents.md`](security-and-incidents.md)

## Annual review log

| Date | By | What was checked | Changes |
|---|---|---|---|
| 2026-12-17 | Draft prepared for Artem Scherban | Rewritten for the V3 concept (link-only meetings, organisers 16+, guests without accounts, AI). Not yet reviewed by him or a lawyer | Purposes, people, processors and risks updated |
| 2026-12-17 | Draft prepared for Artem Scherban | First version, before launch. Not yet reviewed by him or a lawyer | Created |
