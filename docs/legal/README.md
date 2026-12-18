# Legal and privacy documents

> **Everything here is a draft and not legal advice.** It was prepared with AI help from public sources
> and has not been reviewed by a lawyer. A lawyer in Israel must review it before launch, and before
> any of it is relied on.

Metz is published by **Artem Scherban**, an individual in Israel. These drafts follow the V3 concept
([overview](../project/overview.md)): link-only meetings, organisers **16+** with an account, guests
without one, AI that fills in the details, launch in Israel and worldwide. Rewritten for it on
2026-12-17 (phase 1 of the [plan](../project/plan-v1.md)).

## The documents

| File | What it is | Public? | Required by |
|---|---|---|---|
| [`data-inventory.json`](data-inventory.json) | **The source of truth**: every kind of data, why, who sees it, how long, who receives it, the Android permissions, every package | No | Everything below follows it |
| [`privacy-policy.md`](privacy-policy.md) | Privacy policy | Yes, at a web link and inside the app | Google Play, Israel's Privacy Protection Law, the EU and UK GDPR |
| [`terms-of-service.md`](terms-of-service.md) | Terms of use for organisers, and what applies to guests | Yes | Google Play (user-generated content) |
| [`community-guidelines.md`](community-guidelines.md) | Rules for content and behaviour | Yes | Google Play (user-generated content) |
| [`child-safety-standards.md`](child-safety-standards.md) | Ban on child sexual abuse and exploitation; how Metz protects children who may be guests | Yes, at a web link | Google Play Child Safety Standards |
| [`account-deletion.md`](account-deletion.md) | How to delete an account, what is kept | Yes, at a web link | Google Play account deletion |
| [`data-safety.md`](data-safety.md) | Answers for Play Console's Data safety form | No (entered in Play Console) | Google Play |
| [`database-definitions.md`](database-definitions.md) | Database definitions and record of processing; reviewed every year by 31 December | No | Israel's Data Security Regulations (reg. 2); GDPR Art. 30 |
| [`risk-assessment.md`](risk-assessment.md) | Data protection impact assessment | No | GDPR Art. 35 |
| [`security-and-incidents.md`](security-and-incidents.md) | What to do in a breach; the incident record | No | Data Security Regulations (reg. 11); GDPR Art. 33 |
| [`processors.md`](processors.md) | Companies that handle Metz data | No | Data Security Regulations (reg. 15); GDPR Art. 28 |
| [`business-checklist.md`](business-checklist.md) | Trademark, accountant, lawyer, domain, ownership | No | Good practice |
| [`research/`](research/) | The research the drafts are based on, with sources | No | |

## How they stay true

1. **Change the inventory first**, in the same change as the code: a new kind of data, a new package, a
   new permission, a new company receiving data, or a new promise a document makes (`protections`: set to
   `live` only once it is built and tested).
2. **`npm test` fails** until the documents match (`__tests__/docs/legal-test.ts`): every category in the
   privacy policy and the Data safety answers, every package and processor accounted for, the Android
   permissions the same as `app.json`, one contact email, one minimum age, no broken links.
3. **`npm run release:check`** lists everything that still blocks a release: placeholders, drafts, the
   lawyer's review, the package name, anything not built yet, open questions, and the Android permissions
   Expo really generates. It is expected to fail until launch. Its permissions part runs on every push.
4. **Every year by 31 December**, review the [database definitions](database-definitions.md).

The project rules ([`CLAUDE.md`](../../CLAUDE.md)) and the `privacy-sync` skill make Claude do this on
every change.

## Placeholders

Values in `[[double brackets]]` are filled in before launch. `npm run release:check` lists every one left.

| Placeholder | What to put there |
|---|---|
| `[[EFFECTIVE_DATE]]` | The date the documents take effect |
| `[[SUPABASE_REGION]]` | The Supabase region chosen (an EU region, such as Frankfurt, is recommended) |
| `[[LOG_RETENTION]]` | How long Supabase keeps request logs on the plan in use |
| `[[BACKUP_RETENTION]]` | How long Supabase keeps backups on the plan in use |
| `[[ACCOUNT_DELETION_URL]]` | The public web address of the account deletion page |
| `[[IN_APP_DELETION_STEPS]]` | Where account deletion is in the app, once built |
| `[[EU_REPRESENTATIVE]]` | The GDPR representative in the EU (needed: Metz is offered worldwide), and the Digital Services Act legal representative (Art. 13) if the lawyer confirms the act needs one |
| `[[UK_REPRESENTATIVE]]` | The UK GDPR representative in the UK |
| `[[ANTHROPIC_RETENTION]]` | How long Anthropic keeps what Metz sends to its AI, from its terms |
| `[[MAP_SERVICE]]`, `[[MAP_SERVICE_LEGAL_NAME]]`, `[[MAP_SERVICE_REGION]]` | The map and address service, chosen in phase 4 |
| `[[WEB_HOST]]`, `[[WEB_HOST_LEGAL_NAME]]`, `[[WEB_HOST_REGION]]` | Who hosts the meeting pages and the legal pages, chosen with the domain |
| `[[EMAIL_SERVICE]]`, `[[EMAIL_SERVICE_LEGAL_NAME]]`, `[[EMAIL_SERVICE_REGION]]` | The service that sends sign-up and password emails, chosen before phase 2 |
| `[[CONFIRM_2FA_ENABLED]]` | Replace with "on" once two-factor sign-in is on for every account |
| `[[SIGN_IN_RECORD_RETENTION]]` | How long Supabase Auth's own logs keep sign-in records (IP address, device, and the name Google sends) |
| `[[DB_SIGN_IN_RECORD_RETENTION]]` | How long the copy of sign-in records in our database is kept (the login service's audit log), once the owner decides; today there is no end, so this can't stay empty at launch |
| `[[BAN_RETENTION]]` | How long a ban record (a scrambled copy of a banned account's email) is kept, once decided with the lawyer |
| `[[TRANSFER_SAFEGUARDS]]` | The safeguards for data sent to countries without an adequacy decision (the EU standard contractual clauses, Israel's rules on transfers abroad), once each company's agreement is confirmed |
| `[[DSA_CONTACT]]` | The EU Digital Services Act contact point, if the lawyer confirms the act applies |

## Publishing

The public pages must be at public web links (not PDFs), linked from Play Console and from inside the
app. They will be hosted with the meeting pages, on Metz's own domain (phase 4 of the plan); see
[`docs/project/decisions.md`](../project/decisions.md).
