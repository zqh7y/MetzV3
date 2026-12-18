# Who handles Metz data

> **Draft.** Internal. Every company that receives users' personal data, or could, is listed here and in
> [`data-inventory.json`](data-inventory.json) before it is used. A new one is added in the same change as
> the code, with the privacy policy and the Data safety answers updated too.

**Last updated:** 2026-12-18

## Companies that receive users' data

| Company | Status | What it gets | Role | Agreement | Where | Before using it |
|---|---|---|---|---|---|---|
| **Supabase** (Supabase, Inc.) | Planned | Everything Metz stores: accounts, meetings, guests' names, reports, notification addresses, request logs | Processor | Data processing addendum, part of its terms, with the EU standard contractual clauses. A countersigned copy can be requested in the dashboard | [[SUPABASE_REGION]] (an EU region, such as Frankfurt, is recommended); subprocessors such as AWS in other countries | Choose the region; get the countersigned DPA; check its subprocessor list (it gives 30 days' notice of changes) |
| **Anthropic** (Anthropic, PBC) | Planned, phase 3 | Only when the organiser uses the AI: their sentence, and the meeting's details (with its kind and summary) when changing them. Never the names guests add (a sentence can contain names the organiser writes) | Processor | Commercial terms and data processing addendum | United States (to confirm) | Read its terms: whether it keeps or trains on inputs, for how long, where; its rules for apps with users under 18; accept the DPA |
| **Expo push service** (650 Industries, Inc.) | Planned, phase 5 | Organisers' notification addresses and the notification text (never a name or the meeting's title) | Processor | To confirm | United States (to confirm) | Read its terms and DPA |
| **Google (Firebase Cloud Messaging)** (Google LLC) | Planned, phase 5 | Organisers' notification addresses, a Firebase installation ID, the notification text | Processor | Google's data processing terms for Firebase | Google's data centres | Accept the data processing terms in the Firebase console |
| **Google Maps Platform** (Google LLC) | Planned: the main screen's map and the address look-ups are built, meeting pages in phase 4 | From the Android app's main screen and the small map in New meeting and Edit meeting, for signed-in organisers, what Google's map component (the Maps SDK for Android) sends while it shows: the phone's IP address, device and component details, a random identifier to count its users, crash reports from its own code, and how the map is moved, zoomed and tapped (so the area shown, which starts on the organiser's next meeting's place, or New meeting's own place, or on the country of the phone's region setting). Never the phone's own location ("My location" off, location permissions blocked), though Google can estimate a rough area, such as a city, from the IP address. Meeting addresses (typed by the organiser, when the address box is left; filled in by the AI, as soon as it answers; before posting; and when Edit meeting opens for a meeting with no point), alone, sent from Metz's server (the Geocoding API, phase 3) to turn them into map points, and points the organiser taps on the map in New meeting or Edit meeting, alone, to turn them into addresses; points kept at most 30 days; from phase 4, a meeting page shows a "Show map" button and doesn't contact Google about a guest until the guest taps it; then Google receives the guest's IP address and browser | Separate controller: the Maps Platform terms (section 4.4(b)) apply Google's Controller-Controller Data Protection Terms | Google Maps Platform Terms of Service; Controller-Controller Data Protection Terms (version 11, 7 May 2026) | Google's data centres, in the United States and other countries | Create the Google Cloud project's API key for the Maps SDK for Android, restricted to Metz's package and signing keys (SHA-1) and to that one API, and put it in the EAS environments as `GOOGLE_MAPS_ANDROID_API_KEY`; set a billing alert and daily quota caps; never let this key allow another API; the address look-ups use a separate key restricted to the Geocoding API, `GOOGLE_GEOCODING_API_KEY`, kept only in the Edge Function secrets (an Edge Function has no fixed address to restrict it to), with its own daily quota cap; check Google's current disclosure for the SDK before the Data safety form |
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
