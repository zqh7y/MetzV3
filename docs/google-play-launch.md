# Google Play launch and legal checklist

What Metz needs before it goes on Google Play, checked against Google's help pages in December 2026.
Google changes these rules often: re-check each source before submitting.

**This is not legal advice.** The legal pages written for Metz are drafts, in [`docs/legal/`](legal/README.md).
Metz launches in Israel and worldwide: have a lawyer who knows Israeli privacy law, and EU and UK law, review
them before launch.
The research behind them, with sources, is in [`docs/legal/research/`](legal/research/).

`npm run release:check` lists everything in the repository that still blocks a release.

Status: ⬜ not started · 🟨 in progress · ✅ done. Owner: **Code** is built in this repository, **You** do it in Play Console or in person.

## 1. Public web pages

Google needs public URLs for these. They will be hosted on Metz's domain, with the meeting pages.

| | Page | Why it's required | Owner |
|---|---|---|---|
| 🟨 | Privacy policy ([draft](legal/privacy-policy.md)) | Required for every app that handles personal data; linked in Play Console and inside the app; a web page, not a PDF | Code (draft), lawyer reviews |
| 🟨 | Terms of use ([draft](legal/terms-of-service.md)) and community guidelines ([draft](legal/community-guidelines.md)) | Users must accept terms before posting (user-generated content policy); must explicitly ban child sexual abuse and exploitation | Code (draft), lawyer reviews |
| 🟨 | Child safety standards ([draft](legal/child-safety-standards.md)) | Required for apps in the Social or Dating category (and anonymous or random chat apps, which Metz isn't), whatever the users' ages; URL goes in Play Console. Ready either way | Code (draft) |
| 🟨 | Delete your account, on the web ([draft](legal/account-deletion.md)) | Account deletion must also be possible outside the app; URL goes in the Data safety form | Code |
| ⬜ | Hosting for these pages | Public, not geofenced, no analytics. The same host as the meeting pages; not chosen yet | Code, **you** approve |

## 2. Inside the app

| | Requirement | Source policy | Owner |
|---|---|---|---|
| ⬜ | Delete account from inside the app, easy to find, deleting the data (not just deactivating it) | Account deletion | Code |
| ⬜ | Accept the terms before posting anything: organisers at sign-up; guests agree to the community guidelines when they add a name or report, with a link at the button | User-generated content | Code |
| ⬜ | Report a meeting and its organiser from the meeting page, in the app and on the web. Blocking: Metz has no contact between people and no feed, so what a block should do is decided in phase 6 (moderation) | User-generated content | Code |
| ⬜ | A way to raise child safety concerns without leaving the app | Child safety standards | Code |
| ⬜ | Moderation queue that a person actually works through | User-generated content | Code, then **you** moderate |
| ⬜ | Age check at sign-up (date of birth; under 16 refused), in the database too | Child safety, UGC | Code |
| ⬜ | Protections that hold even if a guest is a child (guests have no account and no checked age): no messages between people, no photos, no search, pages close a day after the meeting, a short safety note on every meeting page, reports about children first | Child safety standards | Code |
| ⬜ | Privacy policy and terms linked in the app | User data | Code |
| ⬜ | A short notice everywhere the app or a meeting page asks for data (sign-up, the "I'm coming" form, the report form): what is collected, why, whether it's required, who receives it, the right to see and correct it, with a link to the policy | Israel's Privacy Protection Law s.11 | Code |
| ⬜ | AI: report offensive AI-written text from inside the app, and the AI is instructed to refuse prohibited content (child exploitation, deception). Google's examples are chatbots and image generators; Metz's AI only fills in a form, but build both anyway | AI-Generated Content | Code |
| ⬜ | Ask for notification permission (Android 13 and later) only when the organiser posts a meeting, after saying why; notification text has no names | User data; Android's notification permission | Code (phase 5) |
| ✅ | No location permission: the app never asks where anyone is. The only place stored is the meeting's, typed by the organiser. If that ever changes: an in-app explanation right before the prompt, foreground and approximate only | User data policy; location permissions | Code |
| ⬜ | Open-source licences screen | Most packages' licences require their notice to ship with the app | Code |
| ✅ | Only the Android permissions the app needs: biometrics, storage and "draw over other apps" are blocked in `app.json`, so the generated manifest asks only for internet and vibration (normal permissions, no prompt). Libraries add more when the app is built (Google's map library adds `ACCESS_NETWORK_STATE` and a check for the Google Maps app): check the built app's permissions before submitting | Data minimisation; permissions policy | Code |

## 3. Play Console forms

The answers are drafted from what the app really does; **you** submit them.

| | Form | Notes |
|---|---|---|
| 🟨 | Data safety | Answers drafted in [`legal/data-safety.md`](legal/data-safety.md), kept in line with the data inventory by a test |
| ⬜ | Content rating questionnaire | Users interact and meet in person: answer honestly. Misrepresenting content can get the app removed |
| ⬜ | Target audience and content | Must match the minimum age: 16-17 and 18+. Google's Age-Restricted policy makes apps whose core is matchmaking or "randomly connecting users… with people they do not know" block minors. Metz is link-only, with no search and no strangers to browse, which is why 16+ was chosen; how Google sees it is still Google's call. "Restrict Minor Access" works only with an 18+-only audience, so it doesn't apply. Google says the 16-17 group "may be considered to include children in some locales": then its Families policy can apply there |
| ⬜ | Child safety standards | Standards URL, and the named contact (Artem Scherban). Self-certify the in-app reporting |
| ✅ | Location permission declaration | Not needed: the app asks for no location. (Apps requesting precise location must declare it from 27 January 2027.) `app.json` blocks the three location permissions, so no package (expo-maps adds them if its plugin is ever asked to) can bring them in, and the permissions test checks it |
| ⬜ | App access | Reviewers need a working test account, because the app needs sign-in |
| ⬜ | Store listing | Name, icon (512 by 512: `assets/images/icon.png` made smaller; the Folded Pin, 18 December), screenshots, descriptions, in Hebrew and English. The category (Social, Events…) decides whether the child safety standards form is required |

## 4. Only you can do these

| | Step | Notes |
|---|---|---|
| ⬜ | Google Play developer account and identity verification | Personal account: the owner must be 18+. Shows your legal name, country and email publicly. US$25 |
| ⬜ | Closed test: at least 12 testers, opted in for 14 days in a row | Required for personal developer accounts created after 13 November 2023, before production access |
| ⬜ | Lawyer review of the legal pages | |
| ⬜ | Hosted Supabase project security settings | Apply the auth settings in `supabase/config.jsonc` to the hosted project (`npx supabase config push`, or the dashboard). Turn off **Automatically expose new tables** in the Data API settings. Check it with `npx supabase issues --type security --remote` |
| 🟨 | GitHub settings | ✅ The repository is private. Still to do: add a ruleset for `main` if you get GitHub Pro (a private repository on a free personal account can't have one): require a pull request and the checks App, Secret scan and Database; block force pushes and deletion. Turn on private vulnerability reporting, Dependabot alerts and Dependabot security updates. GitHub's own secret scanning may not be offered for a private repository on a personal plan; the gitleaks job in CI scans every commit either way. Details in `docs/engineering.md` |
| ⬜ | Sign in with Google | In Google Cloud: a project, the OAuth consent screen (app name, logo, the privacy policy's link, a support email; check whether Google must verify it), a **web** client ID (it goes in `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` and in the hosted Supabase's Google provider, with "Skip nonce checks" off), and **Android** client IDs for the package name with the SHA-1 of the debug key and of Play's app signing key (Play Console, App integrity). Never put the client secret in the app. See `supabase/config.jsonc` |
| ⬜ | Google Maps key | In the same Google Cloud project: enable the **Maps SDK for Android**, create an API key restricted to Android apps (Metz's package and the SHA-1 of the debug, upload and Play signing keys) and to that one API, and set a budget alert and daily quota caps. Never add another API to this key: the address look-ups (the Geocoding API) use a separate key, `GOOGLE_GEOCODING_API_KEY`, kept in the Edge Function secrets, because an Android restriction can be faked in a plain web request. Put it in the EAS environments as `GOOGLE_MAPS_ANDROID_API_KEY` (not `EXPO_PUBLIC_`): a production build stops without it. Google's design puts this key in the app, where anyone can read it; the restrictions are what keep it from being used elsewhere |
| ⬜ | Geocoding key | In the same Google Cloud project: enable the **Geocoding API**, create a second API key restricted to that one API (no app or address restriction fits an Edge Function), set a daily quota cap and a budget alert, and save it only in the hosted Supabase project's Edge Function secrets as `GOOGLE_GEOCODING_API_KEY` (`npx supabase secrets set`), never in the app or the repository | Owner |
| ⬜ | Anthropic key | An Anthropic API key for Metz's organisation, with a monthly spend limit, saved only in the Edge Function secrets as `ANTHROPIC_API_KEY`; before that, the data processing addendum and how long Anthropic keeps requests (the inventory's `toConfirm`). Then try real Hebrew and English sentences with Claude Haiku 5.5 | Owner |
| ⬜ | Someone to work the moderation queue and the child safety contact address | Google expects reports to be acted on in a timely way |
| ⬜ | Business steps: trademark search for "Metz" and its logo (the Folded Pin), accountant, domain and professional email, two-factor sign-in everywhere | [`legal/business-checklist.md`](legal/business-checklist.md) |

## 5. The law (for the lawyer to confirm)

- **Israel:** Amendment 13 to the Privacy Protection Law took effect on 14 August 2025. It adds required
  content to privacy notices, may require a data protection officer for some controllers, and raises fines.
  Israel's data security regulations also apply to databases of personal data.
- **Israel, minors:** under the Capacity Law, a minor's contract without a parent's consent may be cancelled.
  There is no digital age of consent in force yet (a draft would set 14). The owner chose no parent step
  for organisers aged 16-17; the lawyer confirms whether that holds. Guests have no account and may be
  children.
- **Israel, contracts:** the Standard Contracts Law presumes broad liability caps and a foreign court unfair;
  the terms avoid both.
- **Israel, spam:** marketing messages need prior written consent (up to NIS 1,000 per message without it).
  The drafts promise no marketing without separate consent.
- **EU and UK (Metz is offered worldwide):** the GDPR and the UK GDPR apply: a legal basis for each use of
  data, access and deletion rights, a representative in the EU and one in the UK (Art. 27), records of
  processing, and an impact assessment (guest names shown to anyone with the link, organisers aged 16-17, AI).
  The EU Digital Services Act may need a legal representative and a point of contact, the UK Online Safety
  Act may apply, and the EU AI Act asks that people know when text was written by AI. For the lawyer to
  confirm, with any other country that needs something.
- **Every country:** what the privacy policy says must match what the app does. A mismatch is the most common way
  apps get into trouble.

## Decisions needed from you

1. ✅ Who publishes the app: Artem Scherban, personally.
2. ✅ The email for privacy and child safety requests: the owner's personal email, for now. A professional
   address on Metz's own domain is recommended before launch.
3. ✅ Minimum age: 16 for organisers. Guests need no account (see
   [`legal/risk-assessment.md`](legal/risk-assessment.md)).
4. ✅ Countries: Israel and worldwide, in Hebrew and English.
5. ✅ Features: the V3 concept in [`project/plan-v1.md`](project/plan-v1.md): one sentence in, one link out.
6. The app's category on Google Play (Social, Events or another).
7. The Android package name (for example `com.yourname.metz`). It can never change once the app is on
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
- [AI-Generated Content policy](https://support.google.com/googleplay/android-developer/answer/13985936?hl=en)
- [Precise location declaration](https://support.google.com/googleplay/android-developer/answer/17033915?hl=en)
- [Policy announcement: 29 October 2026](https://support.google.com/googleplay/android-developer/answer/18100766?hl=en)
- [Location permission compliance by 27 January 2027 (developer community)](https://support.google.com/googleplay/android-developer/thread/479832550/mandatory-steps-for-location-permission-policy-compliance-by-january-27-2027?hl=en)
- [Israel: Amendment 13 goes into effect (Library of Congress)](https://www.loc.gov/item/global-legal-monitor/2025-11-17/israel-amendment-to-privacy-protection-law-goes-into-effect/) (could not be fetched again on 2026-12-17)
- [Israel: key data and cybersecurity laws (Baker McKenzie)](https://resourcehub.bakermckenzie.com/en/resources/global-data-and-cyber-handbook/emea/israel/topics/key-data-and-cybersecurity-laws) (could not be fetched again on 2026-12-17)
