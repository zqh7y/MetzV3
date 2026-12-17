# Decisions

Every decision that shapes Metz, newest first: what was decided, by whom, why, and what else was
considered. Add a row whenever the owner decides something or a technical choice is made between real
alternatives. Never delete a row: when a decision changes, add a new one that says what it replaces.

| Date | Decision | By | Why | Instead of |
|---|---|---|---|---|
| 2026-12-17 | **Safer defaults in the legal drafts, after an independent review**: details of past meetings (place, time, who joined, the discussion) deleted 90 days after the meeting, keeping only show-up totals; a report keeps a copy of what was reported, so deleting an account doesn't delete evidence; parents' requests confirmed through the teen's own account; no meetings at private homes; no promise to tell the police except about child sexual abuse | Claude, from the review | Keeping a record of every meeting someone went to would be a history of where they've been; an abuser could otherwise delete evidence; someone could pretend to be a parent to find a teen. To confirm with the concept | Keeping meetings until the account is deleted |
| 2026-12-17 | **The Android build blocks storage and "draw over other apps" permissions**, so it asks only for internet and vibration. Checked in the manifest `npx expo prebuild` generates | Claude | Expo's template adds them by default; Metz uses neither. Fewer permissions, less to declare and explain | Leaving Expo's defaults |
| 2026-12-17 | **The legal drafts assume the safest teen setup while the minimum age is 13**: teens (13-17) and adults in separate spaces, no private messages for teens, minimal teen profiles, the exact place of a teen meeting only for those who joined | Claude, from the owner's "make it 13+ so documents will be the safest as possible" | Keeping adults and minors apart is the strongest protection a date of birth allows. To confirm with the concept | Mixed meetings with rules |
| 2026-12-17 | **The code is proprietary**: `LICENSE` reserves all rights to Artem Scherban; `package.json` says `UNLICENSED` | Claude, from the owner's "make me the only creator" | Without a licence the code is already all rights reserved, but saying so removes doubt | An open-source licence |
| 2026-12-17 | **Countries at launch: not decided.** Comes with the new concept | Owner | The owner is writing the new V3 concept first | Deciding now |
| 2026-12-17 | **Minimum age stays 13 for now; decided for good with the concept.** The legal drafts are written for 13+ with teen protections | Owner | "We aren't publishing yet." Research the same day: Google Play makes apps whose core is meeting or chatting with strangers block minors (Google decides whether Metz counts), and its tool to keep minors out only works for 18+ apps. In Israel a minor's agreement to the terms can be cancelled without a parent's consent. Claude recommends 18+ | 18+ (recommended), decide with the concept |
| 2026-12-17 | **Minimum age 13.** Teen protections must be designed before any feature that lets people find or contact each other | Owner | The owner's choice. Claude recommended 18+, because the app is about meeting strangers in person; 13+ means more legal duties (minors' data) and the risk of adults meeting minors | 18+ (recommended), 16+ |
| 2026-12-17 | **Publisher: Artem Scherban, personally**, with a personal Google Play developer account. Contact for privacy, safety and child safety: ytevil68@gmail.com, shown publicly | Owner | Fastest and free. A company can take over later (Google allows moving an app to another developer account) | An Israeli company (keeps legal risk away from personal money; costs fees and an accountant) |
| 2026-12-17 | Legal documents live in `docs/legal/`, with a data inventory that a test checks against `app.json` and `package.json` | Claude, owner asked | The documents must always match what the app does | Writing the policy at the end, like V2 |
| 2026-12-17 | Project docs (`docs/project/`), skills and agents (`.claude/`) for new Claude sessions | Owner asked | Every session starts knowing the concept, the rules and where things stand | Explaining it again each session |
| 2026-12-17 | `main` is the only branch. Every commit is authored and committed by the owner, with no co-author lines | Owner | "Make me the only creator" | `master`, AI co-author lines |
| 2026-12-17 | The repository is private | Owner | Keeps the code and plans to the owner | Public |
| 2026-12-17 | No analytics, crash reporting or over-the-air updates until the privacy policy and Data safety answers cover them | Claude | Each sends data off the phone | Adding them early |
| 2026-12-17 | Node 22 for the tools; move to Node 24 before April 2027, when Node 22's support ends | Claude | Supported by Expo SDK 58, and what the dev container and CI use | Node 24 now (not tested here yet) |
| 2026-12-17 | The login session is encrypted on the phone (AES-256-GCM), with the key in the Keychain or Keystore | Claude | A stolen backup or a rooted phone's storage shouldn't hand over the session | Plain storage (V2, and Supabase's simplest example) |
| 2026-12-17 | The database grants nothing by default; every table needs row level security and explicit grants | Claude | A forgotten rule should mean no access, not open access | Supabase's default grants |
| 2026-12-17 | Stack: TypeScript, Expo SDK 58, Expo Router, Supabase. Details in [tech-stack.md](tech-stack.md) | Claude, owner agreed | One language everywhere; the database enforces access; no server to run | Flask + Firebase (V2), Flutter, native Kotlin |
| 2026-12-17 | Start Metz V3 from scratch, using V2 for ideas only | Owner | The owner wanted a fresh start in a somewhat different style. V2's core problems (the whole database rewritten on every request, no email confirmation) are easier to avoid than to fix | Continuing V2 |

## Waiting on a decision

| Question | Why it matters | Needed before |
|---|---|---|
| The new V3 concept: which features | Decides what data is collected, so the privacy policy and Data safety form follow it | Building any feature |
| Countries at launch | Decides which laws apply (Israel; GDPR and the DSA for the EU) | Publishing |
| Minimum age: 13 or 18 | Google Play may require 18+ for an app about meeting strangers; 13+ needs teen protections and parental consent | The concept, and before publishing |
| Teen protections (13-17), if 13+ stays. The drafts assume full separation of teens and adults | The biggest safety risk in the app | Any feature that lets people find or contact each other |
| The Supabase region | Where users' data is stored. An EU region (Frankfurt) is recommended: Israel and the EU recognise each other's data protection | Creating the hosted project |
| The Android package name, like `com.name.metz` | Can never change once the app is on Google Play | The first build |
| Where the public legal pages are hosted | Google Play needs public URLs | Publishing |
