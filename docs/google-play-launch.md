# Google Play launch and legal checklist

What Metz needs before it goes on Google Play, checked against Google's help pages in December 2026.
Google changes these rules often: re-check each source before submitting.

**This is not legal advice.** The legal pages written for Metz are drafts. Have a lawyer who knows Israeli
privacy law (and EU law, if Metz is offered there) review them before launch.

Status: ⬜ not started · 🟨 in progress · ✅ done. Owner: **Code** is built in this repository, **You** do it in Play Console or in person.

## 1. Public web pages

Google needs public URLs for these. They will be routes in this app, hosted on the web.

| | Page | Why it's required | Owner |
|---|---|---|---|
| ⬜ | Privacy policy | Required for every app that handles personal data; linked in Play Console and inside the app | Code (draft), lawyer reviews |
| ⬜ | Terms of use and community guidelines | Users must accept terms before posting (user-generated content policy); must explicitly ban child sexual abuse and exploitation | Code (draft), lawyer reviews |
| ⬜ | Child safety standards | Required for apps in the Social category; URL goes in Play Console | Code (draft) |
| ⬜ | Delete your account (web) | Account deletion must also be possible outside the app; URL goes in the Data safety form | Code |

## 2. Inside the app

| | Requirement | Source policy | Owner |
|---|---|---|---|
| ⬜ | Delete account from inside the app, easy to find, deleting the data (not just deactivating it) | Account deletion | Code |
| ⬜ | Accept the terms before posting anything | User-generated content | Code |
| ⬜ | Report and block users and content, from inside the app | User-generated content | Code |
| ⬜ | A way to raise child safety concerns without leaving the app | Child safety standards | Code |
| ⬜ | Moderation queue that a person actually works through | User-generated content | Code, then **you** moderate |
| ⬜ | Age check at sign-up | Child safety, UGC | Code |
| ⬜ | Privacy policy and terms linked in the app | User data | Code |
| ⬜ | Explain location use in the app before asking for the permission; foreground only | Location permissions (Google's recommended practice) | Code |

## 3. Play Console forms

The answers are drafted from what the app really does; **you** submit them.

| | Form | Notes |
|---|---|---|
| ⬜ | Data safety | Every data type collected or shared, why, whether it's encrypted in transit, and the account deletion URL |
| ⬜ | Content rating questionnaire | Users interact and meet in person: answer honestly |
| ⬜ | Target audience and content | Must match the minimum age |
| ⬜ | Child safety standards | Standards URL, and a named contact person for Google |
| ⬜ | Location permission declaration | Google announced that apps using precise location (`ACCESS_FINE_LOCATION`) must declare it, enforced from 27 January 2027. Using approximate location avoids most of this |
| ⬜ | App access | Reviewers need a working test account, because the app needs sign-in |
| ⬜ | Store listing | Name, icon, screenshots, descriptions |

## 4. Only you can do these

| | Step | Notes |
|---|---|---|
| ⬜ | Google Play developer account and identity verification | |
| ⬜ | Closed test: at least 12 testers, opted in for 14 days in a row | Required for personal developer accounts created after 13 November 2023, before production access |
| ⬜ | Lawyer review of the legal pages | |
| ⬜ | Hosted Supabase project security settings | Apply the auth settings in `supabase/config.jsonc` to the hosted project (`npx supabase config push`, or the dashboard). Turn off **Automatically expose new tables** in the Data API settings. Check it with `npx supabase issues --type security --remote` |
| ⬜ | GitHub settings | Make the repository private. Add a ruleset for `main` if you get GitHub Pro (a private repository on a free personal account can't have one): require a pull request and the checks App, Secret scan and Database; block force pushes and deletion. Turn on private vulnerability reporting, Dependabot alerts and Dependabot security updates. GitHub's own secret scanning may not be offered for a private repository on a personal plan; the gitleaks job in CI scans every commit either way. Details in `docs/engineering.md` |
| ⬜ | Someone to work the moderation queue and the child safety contact address | Google expects reports to be acted on in a timely way |

## 5. The law (for the lawyer to confirm)

- **Israel:** Amendment 13 to the Privacy Protection Law took effect on 14 August 2025. It adds required
  content to privacy notices, may require a data protection officer for some controllers, and raises fines.
  Israel's data security regulations also apply to databases of personal data.
- **EU (only if Metz is offered there):** GDPR applies: legal basis for each use of data, access and deletion
  rights, and more.
- **Every country:** what the privacy policy says must match what the app does. A mismatch is the most common way
  apps get into trouble.

## Decisions needed from you

1. Who publishes the app: you personally, or a company? (The privacy policy must name them.)
2. Which email address handles privacy and child safety requests?
3. Minimum age: 18+ is the simpler and safer choice for an app about meeting strangers in person.
4. Countries: Israel only, or the EU and elsewhere too?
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
- [Policy announcement: 29 October 2026](https://support.google.com/googleplay/android-developer/answer/18100766?hl=en)
- [Location permission compliance by 27 January 2027 (developer community)](https://support.google.com/googleplay/android-developer/thread/479832550/mandatory-steps-for-location-permission-policy-compliance-by-january-27-2027?hl=en)
- [Israel: Amendment 13 goes into effect (Library of Congress)](https://www.loc.gov/item/global-legal-monitor/2025-11-17/israel-amendment-to-privacy-protection-law-goes-into-effect/)
- [Israel: key data and cybersecurity laws (Baker McKenzie)](https://resourcehub.bakermckenzie.com/en/resources/global-data-and-cyber-handbook/emea/israel/topics/key-data-and-cybersecurity-laws)
