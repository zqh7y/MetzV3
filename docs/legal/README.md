# Legal and privacy documents

> **Everything here is a draft and not legal advice.** It was prepared with AI help from public sources
> and has not been reviewed by a lawyer. A lawyer in Israel must review it before launch, and before
> any of it is relied on.

> **Out of date: these drafts describe the old V2 idea** (finding meetings nearby, 13+, teens kept
> apart). The V3 concept ([overview](../project/overview.md)) and the owner's decisions (organisers 16+,
> link-only meetings, guests without accounts, launch worldwide) replace it. Phase 1 of the
> [plan](../project/plan-v1.md) rewrites every document here before any feature is built.

Metz is published by **Artem Scherban**, an individual in Israel. Minimum age in these drafts: **13**;
the owner has since decided **16** for organisers, applied in the phase 1 rewrite.

## The documents

| File | What it is | Public? | Required by |
|---|---|---|---|
| [`data-inventory.json`](data-inventory.json) | **The source of truth**: every kind of data, why, who sees it, how long, who receives it, the Android permissions, every package | No | Everything below follows it |
| [`privacy-policy.md`](privacy-policy.md) | Privacy policy | Yes, at a web link and inside the app | Google Play, Israel's Privacy Protection Law, GDPR |
| [`terms-of-service.md`](terms-of-service.md) | Terms of use | Yes | Google Play (user-generated content) |
| [`community-guidelines.md`](community-guidelines.md) | Rules for content and behaviour | Yes | Google Play (user-generated content) |
| [`child-safety-standards.md`](child-safety-standards.md) | Ban on child sexual abuse and exploitation; teen protections | Yes, at a web link | Google Play Child Safety Standards |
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
   new permission, a new company receiving data.
2. **`npm test` fails** until the documents match (`__tests__/docs/legal-test.ts`): every category in the
   privacy policy and the Data safety answers, every package and processor accounted for, the Android
   permissions the same as `app.json`, one contact email, one minimum age, no broken links.
3. **`npm run release:check`** lists everything that still blocks a release: placeholders, drafts, the
   lawyer's review, undecided countries and package name, anything not built yet, open questions, and the
   Android permissions Expo really generates. It is expected to fail until launch.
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
| `[[KEEP_ONLY_IF_OFFERED_IN_THE_EU]]` | Remove the EU section, or keep it, once the countries are decided |
| `[[EU_REPRESENTATIVE]]` | The GDPR representative in the EU, if offered there |
| `[[CONFIRM_2FA_ENABLED]]` | Replace with "on" once two-factor sign-in is on for every account |
| `[[SIGN_IN_RECORD_RETENTION]]` | How long Supabase Auth keeps sign-in records (IP address, device) |
| `[[PARENTAL_CONSENT_METHOD]]` | How a parent's or guardian's permission is asked for and recorded, once decided with the lawyer |
| `[[DSA_CONTACT]]` | The EU Digital Services Act legal representative and contact point, if offered in the EU |

## Publishing

The public pages must be at public web links (not PDFs), linked from Play Console and from inside the
app. Hosting is not chosen yet; see [`docs/project/decisions.md`](../project/decisions.md).
