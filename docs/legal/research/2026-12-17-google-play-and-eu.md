> Research gathered with AI help on 2026-12-17, from the sources linked in it. Not legal advice. Check each source before relying on it; a lawyer reviews the conclusions.

# Metz: Google Play and EU legal research (checked 2026-12-17)

**Method.** Every claim comes from a page I opened. EUR-Lex returned an AWS bot challenge to every request, so I took the GDPR, DSA, the Israel decision 2011/61/EU and SME Recommendation 2003/361 from the EU Publications Office's official copies (`publications.europa.eu/resource/celex/<CELEX>`). Those are the original Official Journal texts, not consolidated versions. **Pages I could not fetch:** the Council press release of 21 Oct 2026 (403), the EP adopted text T10-0382/2026 (blocked), EP answer E-002617/2025 (empty), Library of Congress (403). "Analysis" marks my own reading, not a source. None of this is legal advice.

## Top flags
1. **A 13+ minimum age conflicts with several Play policies** for an app where strangers meet in person (A7, A10). This is the biggest risk found.
2. **expo-location adds `ACCESS_FINE_LOCATION` by default.** From 27 Jan 2027 that permission requires a Play declaration. If Metz only needs approximate location, exclude it (A6).
3. **Serving the EU from Israel needs an EU GDPR representative (Art. 27) and a DSA legal representative (Art. 13).** Neither has a small-business exemption that fits an always-on app (B1, B3).
4. **The account owner meets Google's 18+ rule.** A personal account shows his legal name, country and email publicly (A8, A9).

---

## A1. Account deletion
- Apps that allow account creation must offer a "readily discoverable" in-app deletion path **and** a web link where users can request deletion. The web link must work without reinstalling the app, name the app or developer as on Play, and be entered in the Data safety form's Data deletion questions.
- Deletion covers the account and its associated user data, including anything declared in Data safety. "Temporary account deactivation, disabling, or 'freezing'… does not qualify." Service providers must be asked to delete their copies too.
- Data may be kept for security, fraud prevention or regulatory compliance. If it is, "you must clearly inform users about your data retention practices", for example in the privacy policy. There is no fixed deadline, only "reasonably quick".
- Sources: https://support.google.com/googleplay/android-developer/answer/13327111 ; https://support.google.com/googleplay/android-developer/answer/10144311
- **Confidence:** high. **Open:** Google's pages say nothing about a deleted user's messages in shared meeting chats. Decide whether to delete or anonymise them, and disclose the choice.

## A2. User-generated content (UGC)
- Users must accept the terms or user policy **before** they create or upload UGC. The terms must define objectionable content and behaviour and prohibit it.
- An in-app system for reporting and blocking objectionable UGC and users is required, with ongoing moderation "reasonable and consistent with the type of UGC" and action "where appropriate".
- 1:1 features (direct messages, mentions) must let users block other users. Public UGC apps must let users report users and content, and block users.
- Apps that lack safeguards against threats, harassment or bullying, "especially toward minors", violate the policy. So do apps that "continually fail to address user complaints". Incidental sexual content must sit behind filters that need two user actions to turn off, and children must be kept out.
- The policy sets no response time and has no rule written for meetup apps.
- Sources: https://support.google.com/googleplay/android-developer/answer/9876937 ; full policy (effective 9 Dec 2026): https://support.google.com/googleplay/android-developer/answer/17190352
- **Confidence:** high.

## A3. Child Safety Standards (Social and Dating apps)
- **Scope:** apps declared as Social or Dating in Play Console, plus anonymous and random chat apps. "The presence or absence of child users in your app is irrelevant."
- **Requirements:**
  1. Published standards that explicitly prohibit child sexual abuse and exploitation (CSAE). They must be on the web, globally accessible, and name the app or developer as on Play. The terms or community guidelines can serve.
  2. An in-app way to send feedback or reports, without leaving the app.
  3. Act on child sexual abuse material (CSAM) once you have actual knowledge of it, for example by removing it.
  4. Comply with child safety laws, including a process to report confirmed CSAM to NCMEC or the relevant regional authority.
  5. A child safety point of contact: a named individual who can act on enforcement notices.
- **In Play Console:** link the standards, certify that the in-app mechanism exists, and designate the contact. This self-certification is required before publishing (announcement of 10 Apr 2025).
- Sources: https://support.google.com/googleplay/android-developer/answer/14747720 ; https://support.google.com/googleplay/android-developer/answer/9878809 ; https://support.google.com/googleplay/android-developer/answer/15899442
- **Confidence:** high on the requirements. **Not confirmed:** the exact name of the Console form (probably on the App content page).

## A4. Privacy policy (User Data policy)
- Put a link in the designated Play Console field **and** in the app (link or text). It must be on an "active, publicly accessible and non-geofenced URL (no PDFs)", must not be editable, and must be clearly labelled as a privacy policy.
- **Required contents:**
  - developer information and a privacy point of contact or a way to send inquiries
  - the types of personal and sensitive data the app accesses, collects, uses and shares
  - secure handling procedures
  - the retention and deletion policy
  - the entity named on the Play listing
- **Prominent in-app disclosure:** shown in normal use, not only in the policy or terms, "immediately" before any runtime permission or consent request. Consent needs an affirmative action; dismissing the screen does not count.
- Source: https://support.google.com/googleplay/android-developer/answer/10144311 . **Confidence:** high.

## A5. Data safety form
- **Collected** means sent off the device, including by SDKs. **Shared** means transferred to a third party.
- **Not "sharing":** transfers to service providers that process data on your behalf, legal transfers, user-initiated or consented transfers, and anonymous data.
- **Not "collection":** ephemeral processing (in memory, only to serve the request in real time), on-device-only processing, and end-to-end encrypted data.
- **Result for Metz:** data stored in Supabase counts as collected, not shared.
- **Data types that apply to Metz:**
  - Approximate location (an area of 3 km² or more); Precise location (under 3 km²)
  - Name, Email address, User IDs
  - Photos
  - Other in-app messages (chat)
  - Other user-generated content (bios, meeting text)
  - App interactions
  - Crash logs, Diagnostics
  - Device or other IDs ("identifiers that relate to an individual device, browser or app", for example the Firebase installation ID)
- Each type is marked optional or required. It is "required" if any version of the app requires it.
- **Security practices:**
  - "Encrypted in transit" may be declared only if it holds for **all** user data.
  - A deletion-request mechanism must be declared. Automatic deletion within 90 days also qualifies.
  - An independent security review (OWASP MASVS) is optional.
- Sources: https://support.google.com/googleplay/android-developer/answer/10787469 ; Age Signals client library collects no data: https://developer.android.com/google/play/age-signals/overview
- **Confidence:** high. **Not confirmed:** whether a push token counts as "Device or other IDs". It probably does.

## A6. Location
- **Foreground** means the app is open and visible. Background location needs its own declaration and a demo video; Metz does not need background location.
- Use the minimum scope ("coarse instead of fine, foreground instead of background"). The prominent disclosure must come before the location runtime prompt.
- **Your note is confirmed: effective 27 Jan 2027.**
  - "All apps requesting precise location (`ACCESS_FINE_LOCATION`) must complete a declaration in the Play Console" justifying why coarse location or the location button is not enough.
  - Apps targeting Android 17 (API 37+) must use the location button for one-time or infrequent precise requests.
  - The declaration opens in December 2026, with "60 day self extensions". The FAQ expects enforcement "in late January 2027" and says the timeline "will harden".
  - No declaration is described for apps that request only coarse location.
- **Expo SDK 58 (the project uses `expo ~58.1.4`):** installing expo-location "automatically adds" both `ACCESS_COARSE_LOCATION` and `ACCESS_FINE_LOCATION`. The docs say fine location can be excluded. expo-location is not yet in `package.json`, and `app.json` currently blocks only biometric permissions.
- Sources: https://support.google.com/googleplay/android-developer/answer/17033915 ; https://support.google.com/googleplay/android-developer/answer/16558241 ; https://support.google.com/googleplay/android-developer/table/12921780 ; https://support.google.com/googleplay/android-developer/answer/9799150 ; https://docs.expo.dev/versions/v58.0.0/sdk/location/
- **Confidence:** high. One search snippet said "30-day" extensions and "late October 2026"; the Google page I opened says 60 days and late January 2027.

## A7. Dating and meetup apps, target audience, content rating
- **Age-Restricted Content and Functionality policy** (announced 30 Oct 2025). Apps must "use the Play Console functionality and tools to block minors" if their core functionality is any of:
  - real-money gambling
  - matchmaking or dating
  - "randomly connecting users to spontaneously communicate with people they do not know"
  - anonymous communication

  Apps where dating is only incidental do not have to block minors but need effective age gates on those features. "Simple age gates that can be easily circumvented may not be considered reasonable." (clarified 15 Apr 2026)
- **Restrict Minor Access:** choose 18+ as the only target age group and tick the box. Users "determined to be under 18" (from their Google Account age or Google's signals) then cannot search for, download or buy the app.
- **Families policy:** "Social apps where the main focus of the app is to chat with people they do not know… must not target children" (examples: chat roulette, dating apps).
- **Content rating:** the IARC questionnaire is mandatory, and misrepresenting the app's content can lead to removal. Interactive features (sharing location, users interacting) are shown separately from the rating. In the EEA, UK, Switzerland, Australia, Brazil, Indonesia and Singapore, minors cannot download apps rated 18+.
- Sources: https://support.google.com/googleplay/android-developer/answer/16302250 ; .../answer/17036597 ; .../answer/16838200 ; .../answer/16550159 ; .../answer/16926792 ; .../answer/9867159 ; .../answer/9893335 ; .../answer/9859655 ; https://support.google.com/googleplay/answer/6209544 ; https://developer.android.com/distribute/age-appropriate-experiences/regional-protections
- **Confidence:** high on the text. **Open:** whether Google will treat "meet people near you" as matchmaking or as random connection with strangers. That is Google's call and I cannot confirm it.

## A8. Testing and developer verification
- **Closed testing:** personal accounts created after 13 Nov 2023 must run a closed test with ≥12 testers "opted in continuously for at least 14 days", then apply for production (review usually within 7 days). The page shows no 2026 change. The exemption for organization accounts is stated only by secondary sources.
- **Personal account:**
  - legal name and address are verified from the payments profile; Google "may require a valid government ID and a credit card"
  - email and phone are confirmed by one-time code
  - device access must be verified in the Play Console mobile app before publishing
  - the fee is US$25
  - **shown publicly:** legal name, country, developer email; the full address if the app is monetized; the phone only for traders
  - trader status must be declared (EEA/UK)
- **Organization account:** a D-U-N-S number is required (free). The legal name, D-U-N-S, address, email and phone are shown publicly.
- **Android developer verification:** effective 30 Sep 2026 in Brazil, Indonesia, Singapore and Thailand, and expanding globally in 2027. New Play apps are registered automatically when created. An existing verified Play identity satisfies the identity check.
- Sources: https://support.google.com/googleplay/android-developer/answer/14151465 ; .../answer/13628312 ; .../answer/6112435 ; https://developer.android.com/developer-verification ; https://developer.android.com/developer-verification/guides/google-play-console
- **Confidence:** high.

## A9. Age of the developer account holder
- "You must be at least 18 years of age to sign up for a Play Console account" (answer/6112435). The same rule appears in answer/13634888. The Developer Distribution Agreement itself has no age clause (I checked the version effective 15 Sep 2025).
- The owner is old enough to be eligible.
- **If the creator were under 18,** Google's pages describe no parent or guardian arrangement. What they do say:
  - account ownership "can't be transferred"
  - owners and admins can invite users; no age is stated for invited users
  - apps can later be transferred between developer accounts, together with users, ratings and declarations
  - an organization account needs D-U-N-S and the ID of an authorized representative

  **Not confirmed:** whether a minor may be an invited user.
- Sources: https://support.google.com/googleplay/android-developer/answer/6112435 ; .../answer/13634888 ; .../answer/6230247 ; .../answer/9844686 ; https://play.google/developer-distribution-agreement.html

## A10. A 13+ audience (13-15, 16-17)
- Target age groups: 5 and under, 6-8, 9-12, 13-15, 16-17, 18+. The 13-15 and 16-17 groups "may be considered to include children in some locales", and for users under 21 "you must consider if they would be considered children under their local laws".
- If a selected group includes children, the **Families policy applies**:
  - social apps must show an in-app reminder about real-world risk before children exchange media or information
  - adults must act before children share personal information
  - adults need a way to manage social features
  - ads must come only from Families self-certified SDKs, behind a neutral age screen
- **Conflicts for Metz at 13+ (analysis):**
  - The Families rule that stranger-chat apps "must not target children" and the Age-Restricted policy, if Google sees Metz as matchmaking or random connection, both point to **adults only**.
  - Restrict Minor Access works only with an 18+-only audience.
  - Child Safety Standards apply whatever the audience.
  - I found **no Google rule written specifically for adults and minors meeting in person**, and no page that says a 13+ meet-strangers app is acceptable.
- **Play Age Signals API (beta):**
  - globally, it returns an age range when the user chooses to share it
  - mandatory in Brazil from Jan 2027 and California from Jan 2027
  - Texas: "Google Play verifies the ages of eligible users"
  - Alabama: expected mid-2027
  - Terms: use it only for age-appropriate experiences, never for "advertising, marketing, user profiling, or analytics"
  - Google "doesn't mandate the use of these features"; deciding whether these laws apply is "your responsibility"
- **Not confirmed from primary sources:** whether Texas's law is currently being enforced. Secondary sources say the Supreme Court allowed enforcement in July 2026. Utah and Louisiana are not on Google's page.
- Sources: https://support.google.com/googleplay/android-developer/answer/9867159 ; .../answer/9893335 ; .../answer/17122218 ; .../answer/16569691 ; https://developer.android.com/google/play/age-signals/overview ; https://developer.android.com/distribute/age-appropriate-experiences/regional-protections

---

## B1. GDPR (developer established outside the EU)
- **Art. 3(2)** applies when goods or services are offered to people in the EU, "irrespective of whether a payment… is required".
- **Art. 13 checklist** (what users must be told when data is collected):
  - (1) controller identity and contact details, and the EU representative's; DPO contact if there is one; the purposes **and** legal basis; the legitimate interests, if that is the basis; recipients; third-country transfers and whether an adequacy decision or safeguards cover them
  - (2) the storage period or the criteria for it; the rights of access, rectification, erasure, restriction, objection and portability; the right to withdraw consent; the right to complain to a supervisory authority; whether providing the data is required by law or contract, and what happens if it is not provided; automated decision-making or profiling, with meaningful information about the logic involved
- **Art. 8** (child's consent):
  - The age is 16 by default; Member States may set "not below 13". It applies only when consent (Art. 6(1)(a)) is the legal basis for a service offered directly to a child. Below that age a parent must give or authorise consent, with "reasonable efforts to verify".
  - **Analysis:** at 18+ this is largely moot. At 13+ it is live for EU users under 16, depending on the Member State. Current per-country ages were **not verified**; the FRA mapping is from 2017.
- **Art. 27:** a written designation of a representative in a Member State where users are. The exception covers only processing that is "occasional", involves no large-scale special-category or criminal data, and is "unlikely to result in a risk". **Analysis:** a continuously running location and meetup app is unlikely to qualify.
- **Art. 30:** records of processing are required. The under-250-employee exception is lost if the processing is likely to create risk, **is not occasional**, or includes special-category or criminal data. So in practice an app keeps records.
  - **Changed this week:** Omnibus IV (2025/0130(COD)) amends the GDPR. The Council adopted it on 11 Dec 2026 and it was signed on 16 Dec 2026; it is awaiting publication in the Official Journal.
  - One secondary source reports the new threshold as under 1,000 employees except for high-risk processing; the proposal said 750. **I did not see the final text.**
- **Art. 35** (data protection impact assessment, DPIA):
  - Required where processing is "likely to result in a high risk". Under WP29/EDPB WP248 rev.01, meeting **two** of the nine criteria usually means a DPIA is needed.
  - Relevant criteria: "data of a highly personal nature" explicitly includes "location data whose collection questions the freedom of movement"; vulnerable data subjects, including children; large scale; innovative use.
  - **Analysis:** location plus users under 18 means two criteria, so a DPIA is expected.
- **Art. 33:** notify the supervisory authority "without undue delay and, where feasible, not later than 72 hours", unless the breach is unlikely to create risk. Document every breach.
- **Art. 34:** tell affected users "without undue delay" when the risk is high, unless the data was, for example, encrypted.
- **Not law:** the Digital Omnibus (2025/0360(COD)) would change this to 96 hours and a high-risk threshold. Its EP status is "Awaiting committee decision".
- Sources: GDPR text https://publications.europa.eu/resource/celex/32016R0679 (EUR-Lex: https://eur-lex.europa.eu/eli/reg/2016/679/oj, blocked) ; WP248 https://ec.europa.eu/newsroom/article29/items/611236 ; https://oeil.europarl.europa.eu/oeil/en/procedure-file?reference=2025/0130(COD) ; https://oeil.europarl.europa.eu/oeil/en/procedure-file?reference=2025/0360(COD)
- **Confidence:** high on the text; medium on the Omnibus IV details.

## B2. Israel adequacy
- Decision 2011/61/EU finds Israel adequate for automated transfers from the EU. It applies to the State of Israel "as defined in accordance with international law", without prejudice to the status of the Golan Heights, Gaza and the West Bank, including East Jerusalem.
- Art. 45(9) GDPR keeps Directive-era decisions in force. On 15 Jan 2024 the Commission concluded that Israel "continues to benefit from adequate data protection safeguards… remain in place" and said it will keep monitoring. The Commission's list still includes Israel, with no 2025 or 2026 change shown.
- **What it means:** EU-to-Israel transfers need no extra safeguards such as SCCs. It does **not** remove GDPR duties under Art. 3(2), including the Art. 27 representative.
- Sources: https://publications.europa.eu/resource/celex/32011D0061 ; https://ec.europa.eu/commission/presscorner/detail/en/ip_24_161 (read via the presscorner API) ; https://commission.europa.eu/law/law-topic/data-protection/international-dimension-data-protection/adequacy-decisions_en
- **Confidence:** high. **Open:** onward transfers from Israel, for example to a US-hosted Supabase region, need their own basis. Not researched.

## B3. Digital Services Act
- **Scope:** the DSA applies to services offered in the EU "irrespective of where the providers… have their place of establishment" (Art. 2(1)), where there is a "substantial connection" (Art. 3(d)-(e)).
- **Is Metz an online platform? (analysis)** It is likely a hosting service and an **online platform** (Art. 3(i)), because meetings are stored and shown to the public. Under recital 14, private chats among a finite group chosen by the sender are outside the platform definition. Open meeting chats with automatic admission may fall inside it.
- **Applies regardless of size:**
  - **Art. 11:** a public single point of contact for authorities, with the languages it accepts.
  - **Art. 12:** a single point of contact for users, electronic and user-friendly, "not solely… automated tools".
  - **Art. 13:** providers with no EU establishment must designate in writing a legal representative in a Member State. The representative "can be held liable", and its name, postal address, email and phone go to the Digital Services Coordinator and are made public.
  - **Art. 14 (terms and conditions):**
    - state any restrictions on user content, the moderation policies and tools (including algorithmic decisions and human review), and the rules of the internal complaint system
    - plain language, public, machine-readable
    - tell users about significant changes
    - if the service is aimed at or mainly used by minors, explain the terms so minors can understand them
    - enforce the terms diligently and proportionately
  - **Art. 16 (notice and action):** an electronic notice form with the listed elements, a receipt confirmation, a decision with redress information, timely and non-arbitrary handling, and disclosure of any automation.
  - **Art. 17 (statement of reasons):** required for every removal, demotion, suspension or account termination, with the listed contents and redress options.
  - **Art. 18:** "promptly" inform the law enforcement of the Member State concerned of any suspected crime involving a "threat to the life or safety" of a person. If the Member State is unclear, inform the state of establishment or legal representative, or Europol.
- **Exempt for micro and small enterprises:**
  - Art. 15 transparency reports (Art. 15(2)).
  - All of Section 3, Arts. 19-28, except Art. 24(3) (Art. 19). That covers the Art. 20 complaint system, Art. 21 out-of-court dispute settlement, Art. 22 trusted flaggers, Art. 23 misuse measures, Art. 24(1), (2) and (5) reporting, user-number publication and the statements-of-reasons database, Arts. 25-27 (interface design, ads, recommender systems) and Art. 28 minors.
  - The exemption lasts 12 months after the status is lost, unless the platform becomes very large.
  - **Thresholds** (Rec. 2003/361/EC): micro means under 10 staff and ≤ €2m turnover or balance sheet; small means under 50 staff and ≤ €10m. An "enterprise" includes "self-employed persons".
- Sources: DSA text https://publications.europa.eu/resource/celex/32022R2065 ; SME definition https://publications.europa.eu/resource/celex/32003H0361
- **Confidence:** high on the text. **Open (not researched):**
  - whether a free, ad-free app by an individual is a service "normally provided for remuneration" (the information-society-service test)
  - whether the Commission's guidance expects small platforms to publish user numbers anyway

## Also noted (outside A/B)
- Israel's Privacy Protection Law Amendment 13 took effect on 14 Aug 2025. It brings stronger enforcement, fines and a broader idea of sensitive data, and the developer is in Israel. Source: https://iapp.org/news/a/israel-marks-a-new-era-in-privacy-law-amendment-13-ushers-in-sweeping-reform (secondary; gov.il not checked).
