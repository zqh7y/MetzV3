# Who handles Metz data

> **Draft.** Internal. Every company that receives users' personal data, or could, is listed here and in
> [`data-inventory.json`](data-inventory.json) before it is used. A new one is added in the same change as
> the code, with the privacy policy and the Data safety answers updated too.

**Last updated:** 2026-12-17

## Companies that receive users' data

| Company | Status | What it gets | Role | Agreement | Where | Before using it |
|---|---|---|---|---|---|---|
| **Supabase** (Supabase, Inc.) | Planned | Everything Metz stores: accounts, meetings, guests' names, reports, notification addresses, request logs | Processor | Data processing addendum, part of its terms, with the EU standard contractual clauses. A countersigned copy can be requested in the dashboard | [[SUPABASE_REGION]] (an EU region, such as Frankfurt, is recommended); subprocessors such as AWS in other countries | Choose the region; get the countersigned DPA; check its subprocessor list (it gives 30 days' notice of changes) |
| **Anthropic** (Anthropic, PBC) | Planned, phase 3 | Only when the organiser uses the AI: their sentence, and the meeting's details when changing them or writing the summary. Never the names guests add (a sentence can contain names the organiser writes) | Processor | Commercial terms and data processing addendum | United States (to confirm) | Read its terms: whether it keeps or trains on inputs, for how long, where; its rules for apps with users under 18; accept the DPA |
| **Expo push service** (650 Industries, Inc.) | Planned, phase 5 | Organisers' notification addresses and the notification text (never a name or the meeting's title) | Processor | To confirm | United States (to confirm) | Read its terms and DPA |
| **Google (Firebase Cloud Messaging)** (Google LLC) | Planned, phase 5 | Organisers' notification addresses, a Firebase installation ID, the notification text | Processor | Google's data processing terms for Firebase | Google's data centres | Accept the data processing terms in the Firebase console |
| **[[MAP_SERVICE]]** | Planned, phase 4 | Meeting addresses, to turn them into map points. A meeting page shows a "Show map" button and doesn't contact it about a guest until the guest taps it; then it receives the guest's IP address and browser | Processor (to confirm: some map services act as a separate controller) | To choose | [[MAP_SERVICE_REGION]] | Choose (Google Maps Platform recommended); check what it logs; accept its DPA |
| **[[WEB_HOST]]** | Planned, phase 4 | The IP address and browser of everyone who opens a meeting page or a legal page | Processor | To choose | [[WEB_HOST_REGION]] | Choose with the domain; no analytics; check what it logs and for how long |
| **[[EMAIL_SERVICE]]** | Planned, before phase 2 | Organisers' email addresses, to send sign-up and password emails | Processor | To choose | [[EMAIL_SERVICE_REGION]] | Choose; accept its DPA; turn off open and click tracking; connect it to Supabase Auth |
| **Google (Sign in with Google)** (Google LLC) | Planned, phase 2 | Only for organisers who choose it: it confirms who they are and sends Metz their email, whether it is verified, their Google account's number, name and picture address (Metz's database keeps none of the last two; Supabase's own Auth logs keep the name as long as they keep logs). It learns that the person uses Metz. At log out and account deletion on the phone the app asks it to forget Metz's access | Separate controller: the Google account is between the person and Google, under Google's terms and privacy policy | Google's terms for Sign in with Google and the Google API Services User Data Policy | Google's data centres | Create the Google Cloud project, the OAuth consent screen (app name, privacy policy link, support email), a web client ID and Android client IDs for the debug and Play signing keys; check whether verification is needed |
| **Google (Gmail)** | Live | Emails people send to the contact address | Email provider, under its own terms | None: a consumer account has no data processing agreement | Google's data centres | Move to a business mailbox with a data processing agreement (for example Google Workspace) |

## Not processors

| Company | Why |
|---|---|
| **Google Maps, Waze** | A guest opens the place there only by tapping a button. Our page sends nothing before that; from then on their own privacy policies apply |
| **GitHub** | Holds the code and runs the checks. Holds no users' data; the repository is private and has no secrets or personal data |
| **Expo (EAS builds)** | Builds the app only. Its push service, above, is separate |
| **Google Play** | Distributes the app. Google is its own controller for Play data; Metz receives no personal data from it |

## Possible later

| Company | When | What changes |
|---|---|---|
| A crash reporter | If added | Processor; must be configured to collect no personal data; declare "Crash logs" |
| EAS Update (over-the-air updates) | If added | Expo receives an install ID and IP address: add it above |
