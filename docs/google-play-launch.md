# Google Play launch and legal checklist

What Metz needs before it goes on Google Play, checked against Google's help pages in December 2026.
Google changes these rules often: re-check each source before submitting.

**This is not legal advice.** The legal pages written for Metz are drafts, in [`docs/legal/`](legal/README.md).
Have a lawyer who knows Israeli privacy law (and EU law, if Metz is offered there) review them before launch.
The research behind them, with sources, is in [`docs/legal/research/`](legal/research/).

`npm run release:check` lists everything in the repository that still blocks a release.

Status: ⬜ not started · 🟨 in progress · ✅ done. Owner: **Code** is built in this repository, **You** do it in Play Console or in person.

## 1. Public web pages

Google needs public URLs for these. They will be routes in this app, hosted on the web.

| | Page | Why it's required | Owner |
|---|---|---|---|
| 🟨 | Privacy policy ([draft](legal/privacy-policy.md)) | Required for every app that handles personal data; linked in Play Console and inside the app; a web page, not a PDF | Code (draft), lawyer reviews |
| 🟨 | Terms of use ([draft](legal/terms-of-service.md)) and community guidelines ([draft](legal/community-guidelines.md)) | Users must accept terms before posting (user-generated content policy); must explicitly ban child sexual abuse and exploitation | Code (draft), lawyer reviews |
| 🟨 | Child safety standards ([draft](legal/child-safety-standards.md)) | Required for apps declared as Social or Dating, whatever the users' ages; URL goes in Play Console | Code (draft) |
| 🟨 | Delete your account, on the web ([draft](legal/account-deletion.md)) | Account deletion must also be possible outside the app; URL goes in the Data safety form | Code |
| ⬜ | Hosting for these pages | Public, not geofenced, no analytics. Not chosen yet | Code, **you** approve |

## 2. Inside the app

| | Requirement | Source policy | Owner |
|---|---|---|---|
| ⬜ | Delete account from inside the app, easy to find, deleting the data (not just deactivating it) | Account deletion | Code |
| ⬜ | Accept the terms before posting anything | User-generated content | Code |
| ⬜ | Report and block users and content, from inside the app | User-generated content | Code |
| ⬜ | A way to raise child safety concerns without leaving the app | Child safety standards | Code |
| ⬜ | Moderation queue that a person actually works through | User-generated content | Code, then **you** moderate |
| ⬜ | Age check at sign-up (date of birth; under 13 refused) | Child safety, UGC | Code |
| ⬜ | Teen protections while the minimum age is 13: teens and adults in separate spaces, no private messages for teens, minimal teen profiles, exact place of a teen meeting only for those who joined, reports about minors first | Child safety standards, Families policy (the 13–15 and 16–17 groups can count as children) | Code |
| ⬜ | Privacy policy and terms linked in the app | User data | Code |
| ⬜ | A short notice where the app asks for data (sign-up first): what is collected, why, whether it's required, who receives it, the right to see and correct it, with a link to the policy | Israel's Privacy Protection Law s.11 | Code |
| ⬜ | For teens (if the 13–15 or 16–17 groups are targeted, Google may treat them as children): a reminder about real-world risks before they share anything; parents able to manage social features | Families policy | Code |
| ⬜ | Explain location use in the app before asking for the permission (prominent disclosure, right before the prompt); foreground and approximate only | User data policy; location permissions | Code |
| ⬜ | Open-source licences screen | Most packages' licences require their notice to ship with the app | Code |
| ✅ | Only the Android permissions the app needs: biometrics, storage and "draw over other apps" are blocked in `app.json`, so the generated manifest asks only for internet and vibration (normal permissions, no prompt) | Data minimisation; permissions policy | Code |

## 3. Play Console forms

The answers are drafted from what the app really does; **you** submit them.

| | Form | Notes |
|---|---|---|
| 🟨 | Data safety | Answers drafted in [`legal/data-safety.md`](legal/data-safety.md), kept in line with the data inventory by a test |
| ⬜ | Content rating questionnaire | Users interact and meet in person: answer honestly. Misrepresenting content can get the app removed |
| ⬜ | Target audience and content | Must match the minimum age. **Risk at 13+:** Google's Age-Restricted policy makes apps whose core is matchmaking or "randomly connecting users… with people they do not know" block minors, and its Families policy says such social apps must not target children. Whether Google sees Metz that way is Google's call. "Restrict Minor Access" works only with an 18+-only audience |
| ⬜ | Child safety standards | Standards URL, and the named contact (Artem Scherban). Self-certify the in-app reporting |
| ⬜ | Location permission declaration | Apps requesting precise location (`ACCESS_FINE_LOCATION`) must declare it, enforced from 27 January 2027. Installing `expo-location` adds fine **and** coarse location by default: add `ACCESS_FINE_LOCATION` to `blockedPermissions` when location is built, and use approximate location only |
| ⬜ | App access | Reviewers need a working test account, because the app needs sign-in |
| ⬜ | Store listing | Name, icon, screenshots, descriptions |

## 4. Only you can do these

| | Step | Notes |
|---|---|---|
| ⬜ | Google Play developer account and identity verification | Personal account: the owner must be 18+. Shows your legal name, country and email publicly. US$25 |
| ⬜ | Closed test: at least 12 testers, opted in for 14 days in a row | Required for personal developer accounts created after 13 November 2023, before production access |
| ⬜ | Lawyer review of the legal pages | |
| ⬜ | Hosted Supabase project security settings | Apply the auth settings in `supabase/config.jsonc` to the hosted project (`npx supabase config push`, or the dashboard). Turn off **Automatically expose new tables** in the Data API settings. Check it with `npx supabase issues --type security --remote` |
| 🟨 | GitHub settings | ✅ The repository is private. Still to do: add a ruleset for `main` if you get GitHub Pro (a private repository on a free personal account can't have one): require a pull request and the checks App, Secret scan and Database; block force pushes and deletion. Turn on private vulnerability reporting, Dependabot alerts and Dependabot security updates. GitHub's own secret scanning may not be offered for a private repository on a personal plan; the gitleaks job in CI scans every commit either way. Details in `docs/engineering.md` |
| ⬜ | Someone to work the moderation queue and the child safety contact address | Google expects reports to be acted on in a timely way |
| ⬜ | Business steps: trademark search for "Metz", accountant, domain and professional email, two-factor sign-in everywhere | [`legal/business-checklist.md`](legal/business-checklist.md) |

## 5. The law (for the lawyer to confirm)

- **Israel:** Amendment 13 to the Privacy Protection Law took effect on 14 August 2025. It adds required
  content to privacy notices, may require a data protection officer for some controllers, and raises fines.
  Israel's data security regulations also apply to databases of personal data.
- **Israel, minors:** under the Capacity Law, a minor's contract without a parent's consent may be cancelled.
  There is no digital age of consent in force yet (a draft would set 14). Users under 18 need a parent's or
  guardian's permission in the drafts.
- **Israel, contracts:** the Standard Contracts Law presumes broad liability caps and a foreign court unfair;
  the terms avoid both.
- **Israel, spam:** marketing messages need prior written consent (up to NIS 1,000 per message without it).
  The drafts promise no marketing without separate consent.
- **EU (only if Metz is offered there):** GDPR applies: legal basis for each use of data, access and deletion
  rights, a representative in the EU (Art. 27), records of processing, and an impact assessment (location
  plus users under 18). The Digital Services Act also needs a legal representative in the EU.
- **Every country:** what the privacy policy says must match what the app does. A mismatch is the most common way
  apps get into trouble.

## Decisions needed from you

1. ✅ Who publishes the app: Artem Scherban, personally.
2. ✅ The email for privacy and child safety requests: the owner's personal email, for now. A professional
   address on Metz's own domain is recommended before launch.
3. 🟨 Minimum age: 13 for now, the safest documents for a 13+ app. To decide again with the concept: 18+ is the
   simpler and safer choice for an app about meeting strangers in person (see
   [`legal/risk-assessment.md`](legal/risk-assessment.md)).
4. Countries: Israel only, or the EU and elsewhere too? (Waiting for the concept.)
5. Features: the same as Metz V2 (map, meetings, a discussion on each meeting, profiles, Google sign-in,
   push notifications), or different? Each kind of data goes into the privacy policy and the Data safety form.
6. The Android package name (for example `com.yourname.metz`). It can never change once the app is on
   Google Play, so it must be chosen before the first build.

## Sources

- [Account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en)
- [User Data policy](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en)
- [Child Safety Standards policy](https://support.google.com/googleplay/android-developer/answer/14747720?hl=en)
- [User Generated Content policy](https://support.google.com/googleplay/android-developer/answer/9876937?hl=en)
- [Moderation requirements in UGC apps](https://support.google.com/googleplay/android-developer/answer/12923286?hl=en)
- [Testing requirements for new personal developer accounts](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)
- [Location in the background](https://support.google.com/googleplay/android-developer/answer/9799150?hl=en)
- [Prominent disclosure and consent](https://support.google.com/googleplay/android-developer/answer/11150561?hl=en)
- [Age-Restricted Content and Functionality policy](https://support.google.com/googleplay/android-developer/answer/16302250?hl=en)
- [Families policy](https://support.google.com/googleplay/android-developer/answer/9893335?hl=en)
- [Data safety form](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en)
- [Precise location declaration](https://support.google.com/googleplay/android-developer/answer/17033915?hl=en)
- [Policy announcement: 29 October 2026](https://support.google.com/googleplay/android-developer/answer/18100766?hl=en)
- [Location permission compliance by 27 January 2027 (developer community)](https://support.google.com/googleplay/android-developer/thread/479832550/mandatory-steps-for-location-permission-policy-compliance-by-january-27-2027?hl=en)
- [Israel: Amendment 13 goes into effect (Library of Congress)](https://www.loc.gov/item/global-legal-monitor/2025-11-17/israel-amendment-to-privacy-protection-law-goes-into-effect/) (could not be fetched again on 2026-12-17)
- [Israel: key data and cybersecurity laws (Baker McKenzie)](https://resourcehub.bakermckenzie.com/en/resources/global-data-and-cyber-handbook/emea/israel/topics/key-data-and-cybersecurity-laws) (could not be fetched again on 2026-12-17)
