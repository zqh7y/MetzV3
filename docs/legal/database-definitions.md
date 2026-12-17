# Metz database definitions and record of processing

> **Draft.** Not reviewed by a lawyer. Internal document, not published. It serves as the database
> definitions document required by Israel's Privacy Protection (Data Security) Regulations 2017,
> regulation 2, and as the record of processing under GDPR Art. 30 if Metz is offered in the EU.
> The detail for each kind of data is in [`data-inventory.json`](data-inventory.json), which is part of
> this document. **Review it every year by 31 December**, and whenever what Metz collects changes.

**Last updated:** 2026-12-17 · **Status:** the database is designed, not in use. No personal data is held.

## The database

| | |
|---|---|
| Name | Metz users database |
| Controller | Artem Scherban, an individual, Israel, ytevil68@gmail.com |
| Responsible for security | Artem Scherban |
| Data protection officer | None. Not required at launch as far as is known; check again at each review (location-based services are a possible trigger) |
| Representative in the EU | [[EU_REPRESENTATIVE]] (only if offered in the EU) |
| Where it is hosted | Supabase, region [[SUPABASE_REGION]] |
| Who has access | Artem Scherban only, who is also the only moderator. Nobody else has access to the database, the Supabase dashboard or the backups |

## Purposes

To run Metz, an app for meeting people nearby in real life: accounts, finding and organising meetings,
talking within a meeting, keeping users safe (reports, blocks, moderation, age protections), security,
and answering users. The purpose of each kind of data is in the inventory. Data is not used for
advertising, sold, or used for any other purpose.

## Whose data

- Users of Metz, aged 13 and over, including minors aged 13 to 17
- People who write to us (users, parents and guardians, the authorities)

## Kinds of data

Every category, with its purpose, legal basis, who sees it and how long it is kept, is in the inventory's
`categories`. Data of special sensitivity under Israel's law (Amendment 13), and special-category data
under the GDPR, is not collected on purpose, but **which meetings a person joins can reveal it** (religion,
health, sexual orientation). It is treated as sensitive: not public and not used for anything else.

## Processors and transfers abroad

| Processor | What it does | Agreement | Where |
|---|---|---|---|
| Supabase, Inc. | Database, login and file storage | Data processing addendum with the EU standard contractual clauses, part of its terms | [[SUPABASE_REGION]]; its subprocessors (for example in the United States) under the same clauses |
| Google (Gmail) | Receives emails sent to the contact address | None: a consumer account. Move to a business mailbox with an agreement before launch | Google's data centres |

Regulation 15 requires a written agreement with every processor that has access to the data, an
assessment of its risks before using it, and checking on it. The full list is in [`processors.md`](processors.md).
Whether Israel's regulations on transferring data abroad need anything beyond the Supabase agreement is
to be confirmed with the lawyer.

## Main risks

See the [risk assessment](risk-assessment.md): mainly location, minors, strangers meeting, and what
joining a meeting can reveal.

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
- Two-factor sign-in on the Supabase and GitHub accounts ([[CONFIRM_2FA_ENABLED]])
- Incidents are handled and recorded as in [`security-and-incidents.md`](security-and-incidents.md)

## Annual review log

| Date | By | What was checked | Changes |
|---|---|---|---|
| 2026-12-17 | Draft prepared for Artem Scherban | First version, before launch. Not yet reviewed by him or a lawyer | Created |
