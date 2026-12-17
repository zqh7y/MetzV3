# Business checklist

> Not legal or tax advice. What a one-person app business usually needs, and where Metz stands. Ask a
> lawyer and an accountant in Israel before launch. Tick items here as they are done.

**Last updated:** 2026-12-17

## Before launch

| Done | Item | Why | Notes |
|---|---|---|---|
| ☐ | **Lawyer review** of every document in `docs/legal/` | The drafts are not legal advice | Bring the risk assessment and the open questions in `data-inventory.json` → `toConfirm` |
| ☐ | **Trademark search for "Metz"** (classes 9, 42, 45) in Israel, and in the US and EU if offered there | A registered "METZ" for consumer electronics (class 9) was seen in search results, not verified. A conflict can force a rename after launch | Israel Patent Office search, USPTO, EUIPO (TMview). Consider registering the name once it's clear |
| ☐ | **Confirm the minimum age (16) and the rules for organisers aged 16-17** with the lawyer | The owner chose 16+; Israel's Capacity Law and other countries' rules for minors still need checking | See the [risk assessment](risk-assessment.md) |
| ☐ | **Accountant**: whether to open a business file (עוסק פטור or עוסק מורשה) | Needed once there is income. A free app with no income may not need one yet | Ask before any income, ads or in-app purchases |
| ☐ | **A professional email** on Metz's own domain, with a data processing agreement (for example Google Workspace) | A personal email is public on Google Play and in every legal document, and a consumer Gmail account has no data processing agreement | Then update `data-inventory.json` → `publisher.contactEmail` and `processors`; tests show every document to change |
| ☐ | **Domain name**, and hosting for the legal pages | Google needs public web links for the privacy policy, child safety standards and account deletion | No analytics on those pages |
| ☐ | **Google Play developer account** (personal) | To publish | Shows the legal name, country and email publicly. New personal accounts must run a closed test with 12 testers for 14 days |
| ☐ | **Two-factor sign-in** on every account | Security | GitHub, Supabase, Expo, Google, the email |
| ☐ | **EU and UK representatives** (GDPR Art. 27, UK GDPR Art. 27), and whether the EU Digital Services Act (a legal representative, Art. 13) and the UK Online Safety Act (risk assessments before launch) apply | Required for a non-EU, non-UK service offered there; Metz is offered worldwide | Paid services exist; ask the lawyer which other countries need something |
| ☐ | **Translations**: Hebrew versions of the public pages (and Arabic, to consider) | Metz launches in Hebrew and English; people must be able to read the rules in their language | A professional translator, checked by the lawyer |
| ☐ | **An email-sending service** for sign-up and password emails | Supabase's built-in one is for testing only | Needed before phase 2. Already a placeholder processor in `data-inventory.json` |
| ☐ | **An Anthropic account** for the AI, with its data processing addendum | Phase 3 fills in meetings with Claude | The owner creates it; the key goes into Supabase's secrets, never the app |

## Ownership of the work

| Done | Item | Notes |
|---|---|---|
| ☑ | Proprietary licence: all rights reserved by Artem Scherban | [`LICENSE`](../../LICENSE) |
| ☐ | **A written agreement before anyone else contributes** (code, design, content) | Without one they may own what they made. Assign the rights to Artem Scherban |
| ☐ | **Open-source licences shown in the app** | Most packages are MIT or similar and require their notice to be shipped. Add a licences screen before launch |
| ☐ | Replace the Expo template's icon and splash images | They carry the Expo logo |

## Later, as it grows

| Item | When |
|---|---|
| A company (בע"מ) instead of an individual | When there is income, investors or more people; limits personal liability |
| Insurance (professional liability, cyber) | Before scaling; ask a broker about apps where people meet |
| Data protection officer | If the law requires it (check at the yearly review) |
| More security work under the Data Security Regulations | At 10,000 people, when anyone else gets access, and at 100,000 people |
| Help with moderation | Before reports outgrow one person |
