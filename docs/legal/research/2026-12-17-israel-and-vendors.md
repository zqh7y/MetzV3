> Research gathered with AI help on 2026-12-17, from the sources linked in it. Not legal advice. Check each source before relying on it; a lawyer reviews the conclusions.

# Metz: legal research for pre-launch documents (Israel + vendors)

Researched 2026-12-17. This is research, not legal advice. A lawyer should review it before anything is relied on.
Confidence: **H** = primary text or the vendor's own page; **M** = reputable law-firm summary or an unofficial translation; **L** = search snippet or inference.
Could not fetch (403/DNS): Library of Congress, Baker McKenzie, gov.il HTML service pages (gov.il PDFs did work), Justia, markinton/trademarkdir. EUIPO eSearch/TMview and the Israeli trademark database were not queried (interactive apps).

## What this means for Metz (inferences from the sources below)
- An individual running the app is a "database controller". Registration is **not** required. Notifying the PPA is required only once there is special-sensitivity data on more than 100,000 people.
- A DPO is probably not required at launch. Location-based app services could trigger the duty later, and the law sets no numeric threshold.
- Security level: "database managed by an individual" while under 10,000 users with at most 2 other people having access. Above that, basic or medium, depending on whether the data counts as special-sensitivity and how many people have access.
- **13+ is the biggest legal risk.** Israel has no age of digital consent in force. A minor's contract is voidable without parental consent. Google Play's child-safety duties already apply to social/dating apps.

---

## C1. Privacy Protection Law, Amendment 13 (in force 14 Aug 2025)
**Findings**
- **Notice (s.11).** Every request for personal data must state:
  - whether there is a legal duty to provide it or it depends on consent, and what happens if the person refuses;
  - the purpose;
  - the controller's name and contact details;
  - who receives the data, and why;
  - the right of access (s.13) and the right to correction (s.14).
- The DPO's contact details must be published if a DPO is required.
- Missing notice can bring:
  - an administrative fine of NIS 50 per person approached (NIS 100 for special-sensitivity data), minimum NIS 30,000;
  - statutory damages of up to NIS 10,000 (s.15A), after the person demanded notice and 30 days passed.
- **Consent.** The PPA's final opinion is dated 25 Feb 2026.
  - Meeting s.11 is only the minimum.
  - Vague wording ("including", "etc.") may make consent invalid.
  - Prefer separate, prominent, granular consent for secondary uses.
  - No dark patterns.
  - Withdrawal should be honoured even though the statute does not mention it.
  - Keep records of consent.
- **"Information of special sensitivity" (closed list):**
  - intimate/family life and sexual orientation; health; genetic data;
  - biometric identifiers used for computerised identification; origin; criminal history;
  - political or religious views; personality assessments; salary and financial activity;
  - data under a statutory duty of confidentiality;
  - location data, but only (a) telecom-provider location/traffic data, or (b) a person's location that reveals one of the categories above.
  - **Photos are not on the list.** They count only if used as a biometric identifier (for example, automated face matching).
  - Inference for Metz: who attended which meeting where could reveal religion, health or sexual orientation (a synagogue, a support group, an LGBTQ meetup). Profile fields on orientation or religion, and chat content, can also be special-sensitivity data.
- **Registration.** Required only for:
  - public bodies;
  - data brokers (main purpose is passing data to others, more than 10,000 people).
- **Notice to the PPA instead of registration.** Required for special-sensitivity data on more than 100,000 people, within 30 days (s.8A(b)). It must include:
  - the controller's details;
  - the DPO, if one is required;
  - a copy of the database definitions document.
- **DPO (s.17B1).** Required for:
  - public bodies;
  - data brokers with more than 10,000 people;
  - core activity that needs "ongoing and systematic monitoring", including tracing **location** or behaviour "on a significant scale";
  - core activity of large-scale processing of special-sensitivity data.
  - "Significant scale" has no numeric threshold.
  - The PPA's July 2025 draft listed "location-based services collecting data via mobile applications" as an example.
  - The final position (about July 2026, per Barnea) gives app and analytics examples broad enough that almost any app might seem to need a DPO.
  - Fines for a private body that does not appoint a DPO can only be imposed after a Minister of Justice order.
- **Data subject rights.**
  - Access (s.13).
  - Correction or deletion of data that is wrong, incomplete, unclear or out of date (s.14).
  - Removal from direct-mailing lists.
  - Erasure for data that came from the EEA (2023 regulations).
  - **No general right to be forgotten yet.**
- **Fines.**
  - NIS 15,000 per refused access or correction request.
  - Per-person fines (NIS 2/4/8 per person in the database).
  - Security-regulation fines up to NIS 320,000, or NIS 640,000 above 1 million people.
  - Micro businesses (turnover up to NIS 4M) have caps of NIS 20,000 / 50,000 per category.
  - A fine is capped at 5% of turnover.
- **Statutory damages.**
  - Up to NIS 10,000 per violation under the new s.15A.
  - The older s.29A (privacy invasion) allows up to NIS 50,000. Chambers cites NIS 100,000, which applies where there was intent to harm; that figure is not verified here.
- **Draft Amendment 15** was published on 30 Nov 2026. **It is not law.** It would add:
  - legal bases for processing;
  - a right to be forgotten;
  - consent from minors aged 14+ for online services, with limits until 16;
  - a duty to do an impact assessment where 2 or more listed triggers apply (including minors' data).

**Sources**
- Naschitz Brandes Amir guide (Hebrew, Aug 2025): https://www.nblaw.com/SpecialProjects/Privacy/Amendment13.pdf
- EBN unofficial English translation of the amended law: https://ebnlaw.co.il/wp-content/uploads/2024/09/Amendment-13-Israeli-Privacy-Law-non-formal-translation.docx
- PPA consent opinion (25 Feb 2026): https://www.gov.il/BlobFolder/legalinfo/consent-2026/he/cpncent-2025.pdf
- Gornitzky summary of the consent opinion: https://www.gornitzky.com/israeli-privacy-protection-authority-publishes-new-guidance-on-obtaining-consent/
- EBN on the DPO draft: https://www.ebnlaw.co.il/media-center/dpo-en
- Barnea on the final DPO position: https://barlaw.co.il/?p=66138
- Meitar (Jul 2025): https://meitar.com/wp-content/uploads/2025/07/Amendment-13-to-the-Privacy-Protection-Law-Is-on-the-Horizon-–-Is-Your-Organization-Ready-for-the-New-Era-in-the-World-of-Privacy.pdf
- Chambers 2026 (law and practice): https://chambers.com/practice-guides/guides/data-protection-privacy-2026/israel/law-and-practice
- Chambers 2026 (trends): https://chambers.com/practice-guides/guides/data-protection-privacy-2026/israel/trends-and-developments
- Pearl Cohen on draft Amendment 15: https://www.pearlcohen.com/israel-publishes-draft-amendment-to-the-privacy-protection-law-bringing-gdpr-principles-to-israel/
- DLA Piper (last updated Dec 2024, out of date): https://www.dlapiperdataprotection.com/?c=IL

**Confidence**
- M–H on the statute text (official Hebrew not read directly, only an unofficial translation and law-firm summaries).
- M on the PPA's DPO position.

**Open points**
- Read the official Hebrew text and the final PPA DPO paper.
- No PPA guidance specific to app privacy policies was found. There is a PPA opinion on the notice duty from July 2022 that was not read.

## C2. Data Security Regulations 2017
**Findings: security levels**
- **"Database managed by an individual".** All of these must apply:
  - the controller is an individual, or a company the individual owns;
  - at most 2 other people have access;
  - fewer than 10,000 people in the database;
  - not a data broker;
  - no professional duty of confidentiality.
  - Only these regulations apply: 1, 2, 6(a), 9(a), 11(a), 12–14 and 20.
- **Medium (First Schedule).**
  - data brokers, public bodies, or a database holding sensitive types of data;
  - the sensitive types include intimate life, health, political or religious beliefs, criminal records, biometrics, and finances;
  - a database is **basic** instead if it falls under the employee/supplier carve-out or **10 or fewer authorised users**. The English text says "one of"; check the Hebrew.
- **High (Second Schedule).**
  - medium-type data **and** 100,000 or more people;
  - or more than 100 authorised users.
- **Basic.** Everything else.
- **Amendment 13's Third Schedule (used for fines)** restates the levels in terms of "special sensitivity":
  - basic still allows special-sensitivity data with 10 or fewer authorised users;
  - high = special-sensitivity data with more than 100 users or 100,000 or more people, or biometrics of 100,000 or more people.
- **Likely level for Metz.** Individual level at launch. Then basic, while 10 or fewer people have access. Medium or high only if the team grows or the user base reaches 100,000 or more. How the "10 or fewer users" exception interacts with the 100,000 threshold is unclear: plan for high at that scale.

**Findings: duties**
- **Database definitions document (reg. 2), at every level:**
  - purposes;
  - data types;
  - transfers abroad;
  - processors;
  - main risks;
  - responsible persons;
  - review every year by 31 December, including whether too much data is kept.
- **Written security procedure (reg. 4).** Required at basic level and above.
- **Inventory of the systems and their structure (reg. 5).**
- **Access control:**
  - least privilege and an up-to-date list of authorisations (reg. 8);
  - at medium level and above, a physical factor (MFA) for access, and remote access through a physical means (reg. 9, 14(c)).
- **Access logging (reg. 10).** At medium and high: automatic logs, kept for 24 months.
- **Encryption in transit over the internet (reg. 14(b)).**
- **Outsourcing agreement (reg. 15).** A written agreement with any provider that gets access (for example Supabase), plus a risk assessment and supervision.
- **Audit (reg. 16).** At medium and high: every 24 months.
- **Risk survey and penetration test (reg. 5(c)-(d)).** At high level: every 18 months.
- **Incidents (reg. 11).**
  - Every level must document security incidents.
  - Medium/high: a "severe security incident" means the PPA must be notified **immediately**.
  - Medium: a severe incident is unauthorised use of a substantial part of the database.
  - High: any unauthorised use.
  - The basic and individual levels have no statutory duty to notify the PPA.

**Sources**
- PPA English translation of the regulations: https://www.gov.il/BlobFolder/legalinfo/data_security_regulation/en/5777%E2%80%932017.pdf
- EBN translation (Third Schedule): link above
- Naschitz Brandes Amir guide (fine tables): link above

**Confidence**
- H on the text of the regulations; M on how they map onto Amendment 13.

**Open points**
- Whether the regulations themselves were re-issued after Amendment 13 was not confirmed.
- The PPA's incident-reporting form page could not be fetched (403).

## C3. Spam law (Communications Law, s.30A)
**Findings**
- An advertisement ("דבר פרסומת", a commercial message that encourages buying something or spending money) needs prior, express, written consent from the recipient. This covers fax, autodialer, SMS and "electronic message".
- "Electronic message" means a coded message sent over the internet to a recipient that can be stored and retrieved by computer. On its wording, this can cover marketing push notifications and emails. Whether it covers push was **not confirmed by any case law found**.
- There is an existing-customer exception, when all of these apply:
  - the person gave their details during a purchase or negotiation;
  - they were told the details would be used for marketing and given a chance to refuse;
  - the advertisement is for similar products.
- The recipient must always be able to opt out, by a simple route.
- Damages without proof of harm: up to **NIS 1,000 per message** if it was sent knowingly.
- Purely service or informational messages are not "advertisements". A message that mixes in marketing content can be an advertisement.

**Sources**
- Knesset amendment (2008): https://fs.knesset.gov.il//17/law/17_lsr_299991.pdf
- Chambers 2026 (consent to advertising must be separate from consent to the terms): link above

**Confidence**
- H on the statute; L on whether it covers push.

## C4. Contracts with users
**Findings**
- **Standard Contracts Law (s.3–4).** Courts may cancel or change unfair terms. These terms are presumed unfair:
  - excluding or limiting liability the supplier would otherwise have;
  - an unreasonable right to cancel, suspend or change obligations;
  - unilaterally changing the customer's obligations;
  - limiting the customer's remedies;
  - shifting the burden of proof;
  - limiting access to the courts (void under s.5);
  - letting the supplier alone choose the jurisdiction or arbitration.
  - **Do not rely on broad liability caps or a foreign forum.**
- Website and app terms have been treated as standard contracts (a district court ruling; seen only in search snippets, so L).
- **Consumer Protection Law.**
  - It covers a "dealer" who provides services "by way of business".
  - It bans misleading statements (s.2) and exploiting a consumer's distress, weakness or ignorance (s.3).
  - Whether a user of a free app counts as a "consumer" is **unconfirmed**.
- **Age of majority is 18** (Capacity Law, s.3). See section M below.

**Sources**
- Standard Contracts Law, unofficial translation: https://goslaw.co.il/wp-content/uploads/2021/03/standard-contracts-law.pdf
- Consumer Protection Law (1981 version only): https://www.wipo.int/wipolex/en/text/128083
- Stanford CIS on a clickwrap forum clause: https://cyberlaw.stanford.edu/blog/2011/09/israeli-court-says-no-forum-selection-clause-clickwrap-agreement (search result, not opened)

**Confidence**
- M; the translation may predate later amendments.

## C5. Apps where strangers meet; location data
**Findings**
- **No Israeli statute or PPA guidance specific to meeting or dating apps was found.**
- Relevant pieces that do exist:
  - location data that reveals a sensitive category is special-sensitivity data (C1);
  - location-based app services are a possible DPO trigger (C1);
  - the PPA's consent opinion gives an example of separate consent for secondary uses of location data.
- Israel Police **Unit 105** (Lahav 433) takes reports of harm to children online:
  - phone 105;
  - an online form with attachments;
  - it has handled about 45,000 cases since 2018.
- **No statutory duty for platforms to report to police was found.**

**Sources**
- Jerusalem Post (June 2023): https://jpost.com/israel-news/crime-in-israel/article-746708
- The gov.il 105 page returned 403.

**Confidence**
- L–M. Tort and negligence exposure was not researched.

## C6. Copyright and user content
**Findings**
- **No statutory safe harbour or notice-and-takedown process for hosts.**
- Liability is contributory and comes from case law (Hebrew University v. Schocken, 2011). It needs:
  - actual infringement;
  - actual knowledge;
  - a substantial contribution.
- Lower courts have treated taking content down after a notice as what keeps a host from having "knowledge" (ALIS v. Rotter). One court said notice-and-takedown "has no legal standing" (Nav N Go).
- The 2019 amendments added:
  - s.48A (facilitating access to infringing content, for profit, while knowing or "ought to have known");
  - s.53A (blocking orders);
  - a court procedure to unmask infringers.
- **A complaint and takedown process is advisable.** (Inference.)

**Sources**
- Stanford WILMAP: https://cyberlaw.stanford.edu/wilmap-israel
- DisCo (Jan 2019): https://project-disco.org/intellectual-property/011719-israel-copyright-amendments-authorize-blocking-orders/

**Confidence**
- M.

## M. Minors 13–17 and an individual operator (added scope)
**Findings**
- **Capacity Law.**
  - s.4: a minor's legal act needs the consent of the minor's representative (a parent).
  - s.5: without that consent the act is voidable, by the parent within 1 month of learning of it, or by the minor within 1 month of turning 18.
  - s.6 exception: an act that is "customary for minors of his age", or where the other side did not know and should not have known the user was a minor, cannot be cancelled, unless it caused real harm.
  - Whether signing up for a free app is "customary" is **untested** (no source found). Terms accepted by 13–17 year olds without a parent may not bind them.
- **Privacy Protection Law.**
  - **There is no age of digital consent in force.**
  - The consent opinion (Feb 2026) has no rule for minors. It notes that information should be accessible to minors, and gives an example of parents consenting for their children.
  - The PPA's **draft** age-assurance guidance (11 Jun 2026):
    - mentions verified parental consent;
    - says high-impact checks such as ID documents should be used only where the law requires them or there is "a concrete risk to minors".
  - The **draft** Amendment 15 would set consent at 14+. It is a draft, not in force.
- **Child protection.**
  - Penal Law s.214 makes publishing obscene material showing a minor an offence, and also possessing or consuming it. The penalty for possession was not confirmed.
  - The Prevention of Sexual Harassment Law (the only translation found is outdated) defines harassment, including sexual references to minors through an educational relationship. Later amendments on publishing sexual images were not read.
  - Bills on under-16 accounts and age verification (2026) **are not enacted**, per search results.
- **Google Play Child Safety Standards** apply to apps declared as Social or Dating, whatever the users' ages:
  - publish standards against child sexual abuse and exploitation (CSAE) on the web;
  - an in-app way to give feedback or report;
  - act on child sexual abuse material (CSAM);
  - comply with child-safety laws;
  - name a child-safety contact.
- **An individual operator.** Everything in C1 and C2 applies the same way to an individual: only personal, non-business collections are exempt. No registration and probably no DPO, as above.

**Sources**
- Capacity Law (Hebrew Wikisource): https://he.wikisource.org/wiki/חוק_הכשרות_המשפטית_והאפוטרופסות
- PPA age-assurance draft: https://www.gov.il/BlobFolder/legalinfo/age-assurance-1/he/age-assurance.pdf
- Pearl Cohen on the age-assurance draft: https://www.pearlcohen.com/israeli-privacy-protection-authority-publishes-draft-guidance-on-age-assurance/
- Google Play Child Safety Standards: https://support.google.com/googleplay/android-developer/answer/14747720
- Prevention of Sexual Harassment Law (ICJ translation, file dated 2010): https://icj.org/wp-content/uploads/2013/05/Israel-Prevention-of-Sexual-Harassment-Law-5758-1998-eng.pdf

**Confidence**
- H on the Capacity Law and Google Play; M on the PPA drafts; L on criminal law and bills.

**Open points**
- Whether parental consent is needed in practice.
- Liability exposure if a minor is harmed at an in-person meeting.
- Get a lawyer's opinion. **An 18+ minimum removes most of these risks.**

---

## D1. Supabase
**Findings**
- **Role and DPA.**
  - Supabase is a **processor**. The DPA "forms part of" the Terms, and accepting the Terms has the effect of signing the SCCs.
  - A countersigned copy can be requested in the dashboard (Organization → Documents, via a PandaDoc flow, per the dashboard code). This was not verified first-hand.
- **SCCs.** Module 2/3, governed by Irish law, plus the UK and Swiss addenda. DPF is not mentioned.
- **Data transfers.**
  - Data goes to the US and Singapore under SCCs.
  - Logs are stored in the EU.
  - CDN caching can be global.
- **Breach notice** within 48 hours "where feasible".
- **Deletion** within 30 days of the end of the contract.
- **Subprocessors.**
  - List at https://supabase.com/legal/customer-resources/subprocessor-list (PDF dated 12 Oct 2026), with 30 days' notice of changes.
  - It includes AWS, Google, Cloudflare, Vercel, Postmark (email), Sentry, OpenAI, and others.
- **Regions.** 17 in total, including Frankfurt (eu-central-1), Ireland, Paris and Stockholm. There is no Israel region.
  - The database, backups, Auth and Storage stay in the chosen region.
- **Certifications.**
  - SOC 2 Type 2 (report for Team and Enterprise plans).
  - ISO 27001.
  - HIPAA with a BAA and an add-on.
  - AES-256 at rest, TLS in transit.

**Sources**
- DPA: https://supabase.com/legal/customer-resources/data-processing-addendum
- Data residency FAQ: https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq
- Regions: https://supabase.com/regions
- Subprocessor PDF: https://supabase.com/legal/subprocessor-list/October-12-2026.pdf
- Security: https://supabase.com/security
- SOC 2: https://supabase.com/docs/guides/security/soc-2-compliance

**Confidence**
- H.

## D2. Expo / EAS
**Findings**
- Expo says it is a **controller** for developer data and a **processor** for end-user data.
- **Push notifications.**
  - Expo stores push tokens.
  - Payloads are held only in memory and queues, and deleted after handoff to FCM/APNs.
- **EAS Update** requests carry:
  - a random install ID;
  - the IP address;
  - platform and version details;
  - the IDs of failed updates;
  - the text of a launch error (kept 3 days).
- Expo's suggested Play Data safety answers:
  - "Device or other IDs" and "Crash logs";
  - collected, not shared;
  - required;
  - encrypted in transit.
- Expo is SOC 2 Type 2 and claims DPF compliance. Its subprocessors include Google and Apple for push, and AWS.
- **No public DPA was found.** Ask Expo for one.

**Sources**
- Privacy policy (updated 10 Nov 2026): https://expo.dev/privacy
- Privacy explained: https://expo.dev/privacy-explained
- EAS Update store declarations: https://docs.expo.dev/eas-update/store-privacy-declarations/
- Push FAQ: https://docs.expo.dev/push-notifications/faq/
- Security: https://expo.dev/security
- Subprocessors: https://expo.dev/privacy/subprocessors

**Confidence**
- H.

## D3. Firebase Cloud Messaging
**Findings**
- FCM processes Firebase installation IDs (kept until deleted through the API, then purged within 180 days), the app version, and a user agent.
- Google is generally a **processor**.
- The data is encrypted in transit.
- **The Play Data safety form must include data that SDKs collect.** Anything sent off the device counts as "collected". Passing data to a service provider is not "sharing".
- Expect to declare "Device or other IDs" for app functionality.
- **Account deletion requirement:**
  - an in-app path to delete the account;
  - a web link where users can request deletion;
  - the associated data must be deleted too.

**Sources**
- Firebase privacy: https://firebase.google.com/support/privacy
- Firebase Play data disclosure: https://firebase.google.com/docs/android/play-data-disclosure
- Data safety guidance: https://support.google.com/googleplay/android-developer/answer/10787469
- Account deletion: https://support.google.com/googleplay/android-developer/answer/13327111

**Confidence**
- H.

## D4. Open-source licence notices
**Findings**
- **MIT:** include the notice "in all copies or substantial portions".
- **ISC:** the notice must "appear in all copies".
- **BSD-3:** binary distributions must reproduce the notice, conditions and disclaimer "in the documentation and/or other materials". Do not use the authors' names to endorse the app.
- **Apache-2.0 (s.4):**
  - give recipients a copy of the licence;
  - mark files you modified;
  - keep the existing notices;
  - include the NOTICE file's attributions (one allowed place is "a display generated by the Derivative Works").
- **Common practice:** an in-app licences screen.
  - Google says developers are responsible for this and offers `oss-licenses-plugin`.
  - Inference: that plugin reads Gradle/POM data only. JavaScript (npm) licences need a separate collector.

**Sources**
- MIT: https://opensource.org/license/mit
- BSD-3: https://opensource.org/license/bsd-3-clause
- ISC: https://opensource.org/license/isc-license-txt
- Apache-2.0: https://www.apache.org/licenses/LICENSE-2.0
- Google open-source notices: https://developers.google.com/android/guides/opensource

**Confidence**
- H.

## D5. Trademark ("Metz")
**Findings: how to check**
- **Israeli database:** https://trademarks.justice.gov.il/TradeMarkSearch/TradeMarkSearch?lang=en. Filing is at trademarksonline.justice.gov.il. Israeli data is also sent every week to TMview and to WIPO's Global Brand Database.
- **Also search:** EUIPO TMview/eSearch and USPTO.
- **Relevant classes (Nice 12-2024):**
  - **9:** downloadable software;
  - **42:** SaaS/PaaS;
  - **45:** "dating services, online social networking services";
  - 38 points online social networking to class 45.

**Findings: quick check (not verified)**
- From search snippets only (the pages could not be opened):
  - USPTO reg. 6044508, METZ, **class 9**, owner Metz Consumer Electronics GmbH, status "registered" (TVs, radios, hi-fi);
  - serial 79379808, classes 9 and 20 (conflicting status);
  - METZ CONNECT (Albert Metz GmbH), registered;
  - Metz Mannheim GmbH holds 4 US marks.
- **EU, Israeli, class 42 and class 45 checks were not done.**

**Sources**
- WIPO technical report (Israel, 2024): https://confluence.wipo.int/confluence/spaces/ATR/pages/1640669323/CWS+ATR+TM+2024+IL
- Nice classification (USPTO): https://www.uspto.gov/trademarks/trademark-updates-and-announcements/nice-agreement-twelfth-edition-version-2024-general

**Confidence**
- H on how to check; **L on the METZ results**.

**Open points**
- Run TMview and the Israeli database for METZ in classes 9, 42 and 45 before branding.
- An existing class-9 METZ mark (consumer electronics) is a possible conflict.
