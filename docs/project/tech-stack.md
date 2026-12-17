# Tech stack: what we use and why

Short on purpose: what each thing does, why we picked it, and what we picked it over.
Every package in `package.json` is listed at the bottom; a test fails if one is missing, so this file
can't fall behind.

## The app

| Tech | What it does | Why this one | Instead of |
|---|---|---|---|
| **TypeScript** | The language for everything | Catches mistakes before the app runs. One language for the app, tests and server code | Plain JavaScript (no type checks) |
| **React Native** | Draws real Android and iOS screens from TypeScript | One codebase for Android, iOS and web. You already know it from V2 | Flutter (new language, Dart), Kotlin (Android only) |
| **Expo** (SDK 58) | The toolkit around React Native: phone features, builds, updates | No Android Studio needed. Maintained modules for camera, location, notifications | Bare React Native (more native code to keep working ourselves) |
| **Expo Router** | Screens and navigation, one file per screen | Links and web addresses for every screen come built in (needed for sharing a meeting) | React Navigation on its own (Expo Router is built on it and adds links) |
| **React Compiler** | Makes screens re-render less, automatically | Faster app without hand-tuning | Hand-written `useMemo` everywhere |

## The backend

| Tech | What it does | Why this one | Instead of |
|---|---|---|---|
| **Supabase** | Database, login, live updates, file storage, server functions, all hosted | No server for us to run or patch. Open source, so we can move off it | Our own Flask server like V2 (we'd write and secure everything), Firebase (its main database isn't SQL, and it's harder to move away from) |
| **PostgreSQL 17** | The database | Real tables, links between them and rules the data must follow | NoSQL like Firestore (meetings, people and reports are linked data) |
| **Row level security** | The database decides who may read or change each row | Even a hacked or fake app can't read other people's data | Checking permissions only in app code (the app can't be trusted) |
| **Supabase Auth** | Sign-up, login, email confirmation | Built in, and the database knows who is asking (`auth.uid()`) | Firebase Auth plus our own tokens (V2: two systems glued together) |
| **pg_cron** | Runs a database job on a schedule: deleting unfinished sign-ups and the login records of deleted people every night, and within minutes for a refused under-16 (later, closing and deleting old meetings) | Built into Supabase's Postgres; the job is part of a migration, so it's tested and reviewed like the rest | A scheduled server function (another piece to secure), deleting by hand |

## On the phone: keeping the login safe

| Tech | What it does | Why this one | Instead of |
|---|---|---|---|
| **expo-crypto** | Encrypts the login session (AES-256-GCM) | Expo's own, uses the phone's built-in crypto | A JavaScript crypto library (slower, one more thing to trust) |
| **expo-secure-store** | Keeps the encryption key in the Keychain (iOS) or Keystore (Android) | The safest place on a phone for a key. Meant for small values, so it holds the key, not the session | Storing the session in plain text (Supabase's simplest example) |
| **expo-sqlite** | Holds the encrypted session | Expo's own storage, what Expo's Supabase guide uses | AsyncStorage (one more package, same job) |

## Building, testing, shipping

| Tech | What it does | Why this one | Instead of |
|---|---|---|---|
| **EAS Build and Submit** | Builds the Android app in the cloud and uploads it to Google Play | Made by Expo. Keeps the signing key safe, no local Android setup | Building with Gradle on your own computer |
| **Jest** with **jest-expo** | Unit tests | Expo's recommended test setup | Vitest (Expo's test preset is built for Jest) |
| **pgTAP** | Database tests: row security, permissions, functions | Tests run inside Postgres, where the rules live. Supabase CLI runs them | Testing the database only through the app |
| **Supabase CLI** | Local database, migrations, database tests, security checks | Official tool, same checks locally and in CI | Changing the database by hand (never allowed) |
| **Unicode data from Babel** (`regenerate-unicode-properties`, already installed with Expo's Babel, not added) | `scripts/unicode-marks.mjs` prints the list of accent characters the database refuses in names, and a test checks it equals what the app's rule compiles to | The app's rule is compiled by Babel with its own Unicode data, so the database must use the same data or the two would disagree on some characters | Node's built-in Unicode data (older than Babel's: 39 characters differed) |
| **ESLint** and **Prettier** | Finds mistakes, fixes formatting | Expo's lint config plus the standard formatter | Arguing about formatting |
| **Git**, **GitHub** | Code and its history, private repository | Standard | Anything else |
| **GitHub Actions** | Runs every check on every push and pull request | Free with GitHub, next to the code | A separate CI service |
| **Git hooks** | Before a commit: blocks secrets and `.env` files. Before a push: runs the checks | Catches problems before they leave your computer | Finding them in CI, after the push |
| **gitleaks** | Scans every commit for passwords and keys | Free, open source, runs locally and in CI | GitHub secret scanning (may not be offered for private personal repositories) |
| **Dependabot** | Opens updates when a package has a security hole | Built into GitHub | Checking by hand |
| **Docker** | Runs the local Supabase database | What the Supabase CLI needs | Installing Postgres by hand |
| **Dev container** | A ready computer setup (Node 22, Docker) in VS Code or Codespaces | Everyone gets the same tools | "Works on my machine" |
| **Node.js 22** | Runs the tools (not part of the app) | A long-term support version Expo SDK 58 supports. Supported until April 2027, so we move to Node 24 before then | Older versions (Expo SDK 58 needs 22.13 or newer) |

## Not chosen yet

Each of these changes what data leaves the phone, so the choice comes with an update to the privacy
policy and the Data safety form.

| Need | Options | Leaning |
|---|---|---|
| The AI (phase 3) | Claude from Anthropic, called only from a Supabase Edge Function; OpenAI (GPT); Google (Gemini) | Claude: strong in Hebrew and English, answers in an exact form. Model: Claude Opus 5.5 or the much cheaper Claude Haiku 5.5, decided by testing real sentences. Claude is made by the company that makes Claude Code, so weigh that recommendation with it in mind |
| Address to map point, and the map (phase 4) | Google Maps Platform, Mapbox, providers built on OpenStreetMap | Google Maps Platform: best address data in Israel. The page shows a "Show map" button: the map company isn't told about a guest until they tap it |
| Push notifications (phase 5) | Expo push notifications (expo-notifications, which uses Firebase Cloud Messaging on Android), Firebase directly, OneSignal | Expo push. Notification text never holds names or other personal data |
| Meeting pages and the legal pages on the web (phase 4) | The same Expo Router screens exported for the web, on Metz's own domain (host not chosen: EAS Hosting or another); a separate website | The app's own screens: one screen for app and web. Android App Links open the app when it's installed |
| Sign-up and password emails (with the domain) | Brevo (French, data in the EU, about 300 emails a day free), Resend (3,000 a month free), Postmark, Amazon SES. All need a verified domain. Firebase Authentication was checked and declined (see decisions) | Brevo. Plugged into Supabase Auth as its email server (SMTP); Supabase's built-in email is for testing only |
| Crash reports | Sentry, or none | None until the privacy policy covers it |

## Every package

Updated with every change to `package.json`. "Template" means it came with the Expo starter app and
nothing uses it yet; before launch, anything still unused is removed.

**In the app**

| Package | What it's for |
|---|---|
| `expo` | The Expo toolkit |
| `react` | The UI library React Native is built on |
| `react-native` | Native screens from TypeScript |
| `react-dom` | React for the web build |
| `react-native-web` | Runs the app in a browser (web preview, public pages) |
| `expo-router` | Screens and navigation |
| `expo-linking` | Opens links into the app (needed by Expo Router) |
| `expo-constants` | Reads the app's config at run time (needed by Expo Router) |
| `react-native-screens` | Native screen containers (needed by Expo Router) |
| `react-native-safe-area-context` | Keeps content away from the notch and edges (needed by Expo Router) |
| `react-native-gesture-handler` | Swipes and drags. Template |
| `react-native-reanimated` | Smooth animations. Template |
| `react-native-worklets` | Runs animation code off the main thread (needed by Reanimated). Template |
| `@supabase/supabase-js` | Talks to Supabase |
| `expo-crypto` | Encrypts the login session |
| `expo-secure-store` | Keeps the encryption key in the Keychain or Keystore |
| `expo-sqlite` | Holds the encrypted session |
| `expo-dev-client` | Development builds with debugging tools |
| `expo-splash-screen` | The screen shown while the app starts |
| `expo-status-bar` | Controls the phone's status bar. Template |
| `expo-system-ui` | Makes light and dark mode work on Android (`userInterfaceStyle` in `app.json`) |
| `expo-font` | Loads custom fonts. Template |
| `expo-image` | Fast image display (for profile pictures later). Template |
| `expo-symbols` | iOS system icons. Template |
| `expo-glass-effect` | iOS glass-style backgrounds. Template |
| `@expo/ui` | Native SwiftUI and Jetpack Compose components. Template |
| `expo-web-browser` | Opens web pages in an in-app browser (for sign-in later). Template |
| `expo-device` | Reads the phone model. Template |

**Tools only (not in the app)**

| Package | What it's for |
|---|---|
| `typescript` | Type checking |
| `@types/jest`, `@types/node`, `@types/react` | Type information for Jest, Node and React |
| `jest`, `jest-expo` | Unit tests |
| `eslint`, `eslint-config-expo` | Finding mistakes |
| `prettier`, `eslint-config-prettier`, `eslint-plugin-prettier` | Formatting, checked by the linter |
| `expo-doctor` | Checks the Expo setup and package versions |
| `supabase` | The Supabase CLI |
