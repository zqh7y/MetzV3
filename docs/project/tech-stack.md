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
| **pg_cron** | Runs a database job on a schedule: deleting unfinished sign-ups and the login records of deleted people every night, and within minutes for a refused under-16; every hour, deleting meetings 30 days after they start, map points after 30 days, and old limit counters | Built into Supabase's Postgres; the job is part of a migration, so it's tested and reviewed like the rest | A scheduled server function (another piece to secure), deleting by hand |

## The server functions (phase 3)

Code that must hold a secret key runs here, never in the app. None of these are in `package.json`:
the functions load them themselves, pinned to exact versions.

| Tech | What it does | Why this one | Instead of |
|---|---|---|---|
| **Supabase Edge Functions** (Deno, TypeScript) | Small server functions: `meeting-ai` and `find-place` in `supabase/functions/`. They hold the Anthropic and Google keys in their secrets and check the caller through the database | Part of Supabase, so no other server to run or secure; the same TypeScript as the app, and the rules the app and the functions share are one file (`supabase/functions/_shared/`) | Our own server (one more thing to run and patch); calling Anthropic from the app (the key would ship in the app: never) |
| **Claude Haiku 5.5** (`claude-haiku-5-5`, Anthropic) | Turns the organiser's sentence into the meeting's details, and changes them from another sentence. It answers in a fixed form (Anthropic's structured outputs), at low effort | The owner's choice: about a tenth of a US cent or less per sentence, good in Hebrew and English, and the fixed form means it can only fill in fields. It has no tools and sees only the sentence, the current details and the date. Made by the company that makes Claude Code, which recommended it: the owner knew | DeepSeek (cheaper; keeps data in China); Claude Opus 5.5 (better, about forty times the price); OpenAI's GPT, Google's Gemini |
| **Anthropic TypeScript SDK** (`@anthropic-ai/sdk` 1.22.0, loaded by the function as `npm:@anthropic-ai/sdk@1.22.0`) | Calls Claude from `meeting-ai` | Anthropic's official library: it keeps up with the API, handles retries and errors | Calling the API by hand with `fetch` (more code to keep right) |
| **Google Geocoding API** (Google Maps Platform) | Turns a meeting's typed address into its point on the map, and a point the organiser taps on New meeting's map into its address (reverse geocoding), from `find-place` | The same company and project as the map, the best address data in Israel. A second Google key, kept only in the function's secrets and restricted to this API. Google's terms let us keep a point at most 30 days, so it is cleared then and found again | Mapbox (another company); OpenStreetMap's Nominatim (its free service forbids apps' heavy use; weaker data in Israel) |
| **supabase-js in Deno** (`npm:@supabase/supabase-js@2.120.1`) | Lets the functions call the database as the person who asked (their own session, so every rule applies), and save a map point with the service role | The same library the app uses | Raw SQL connections from the function (would skip row level security) |

## On the phone: keeping the login safe

| Tech | What it does | Why this one | Instead of |
|---|---|---|---|
| **expo-crypto** | Encrypts the login session (AES-256-GCM) | Expo's own, uses the phone's built-in crypto | A JavaScript crypto library (slower, one more thing to trust) |
| **expo-secure-store** | Keeps the encryption key in the Keychain (iOS) or Keystore (Android) | The safest place on a phone for a key. Meant for small values, so it holds the key, not the session | Storing the session in plain text (Supabase's simplest example) |
| **expo-sqlite** | Holds the encrypted session | Expo's own storage, what Expo's Supabase guide uses | AsyncStorage (one more package, same job) |

## On the phone: the screens and signing in

| Tech | What it does | Why this one | Instead of |
|---|---|---|---|
| **Inter** (a font, not a package: three files in `assets/fonts/`) | The app's typeface, in three weights | Made for screens and very readable at small sizes; free under the SIL Open Font License 1.1, which allows bundling it in an app (the licence is in `assets/fonts/OFL.txt` and must be shown on the open-source licences screen). **It has no Hebrew letters**: Hebrew text shows in the phone's own Hebrew font, the owner's choice of 18 December | The phone's own font (different on every phone), Google Sans (not licensed for other apps), Heebo, Rubik or Assistant (they have Hebrew too; the owner compared Heebo and kept Inter) |
| **Bricolage Grotesque** (a font, not a package: one file in `assets/fonts/`) | Every screen's title, in one weight (ExtraBold, 800), 34 high. Also "metz" beside the logo and the name after "Hi," on the main screen | The owner asked for titles in another font, big and styled (18 December). A display font with character that still reads plainly; free under the SIL Open Font License 1.1 with no reserved name, which allows bundling it (the licence is in `assets/fonts/OFL-BricolageGrotesque.txt` and must be shown on the open-source licences screen). Taken from Expo's packaging of Google Fonts (`@expo-google-fonts/bricolage-grotesque` 0.4.2, the file only, the package not installed). **No Hebrew letters**: a Hebrew title shows in the phone's own font | Rubik (has Hebrew, plainer), Unbounded (too wide for long titles), Fredoka (rounded, "like a child app" to the owner), Pacifico (handwriting: used for the main screen's "Hi," for a while on 18 December, removed with the map-and-sheet main screen) |
| **Playfair Display**, italic (a font, not a package: one file in `assets/fonts/`) | Only "Hi," on the main screen, in one face (Medium Italic, 500), 24 high; the name after it is in Bricolage Grotesque | The owner asked for "Hi," in a curved, elegant font (18 December), then found a curly script (Great Vibes) too much, and asked for the name in another font that goes with it. An elegant serif italic, calm and easy to read; free under the SIL Open Font License 1.1, which allows bundling it unchanged (its licence, in `assets/fonts/OFL-PlayfairDisplay.txt`, reserves the name "Playfair Display" only for changed copies, and must be shown on the open-source licences screen). Taken from Expo's packaging of Google Fonts (`@expo-google-fonts/playfair-display` 0.4.2, the file only, the package not installed). **No Hebrew letters** | Great Vibes (the first try: too curly), Cormorant Garamond italic (thinner), Dancing Script (handwriting, more casual), Parisienne, Allura, Satisfy |
| **Microsoft Fluent Emoji**, eight 3D pictures (pictures, not a package: `assets/images/kinds/`) | The flat waving hand after the name on the main screen, 22 high, until 19 December (gone with the name's pill); since 18 December the 3D picture on each kind chip in New meeting (a pizza, a basketball, a graduation cap, a party popper, a joystick, a tent, popcorn, sparkles), 40 high over the chip's left edge, 120-pixel files of 9 to 17 KB | The owner's pick of five (18 December), after Gemini's hands looked bad. The same hand on every phone, where the phone's own 👋 differs from maker to maker. Free under the MIT licence, which allows bundling it with its notice (in `assets/images/LICENSE-fluent-emoji.txt`, to show on the open-source licences screen). Taken from Microsoft's `fluentui-emoji` repository on GitHub (`waving_hand_flat.svg`), turned into a 66-pixel picture so no SVG library is needed | Fluent's 3D hand, Twemoji's hand (CC BY 4.0: asks for a credit), the phone's own emoji, Gemini's drawings (the owner: "this look bad") |
| **Gradient** (React Native's own `backgroundImage` style, not a package) | Pink running into orange on the main buttons (`accentFill` in `src/ui/theme.ts`) | Built into React Native 0.88 and drawn by the web build too, so no package is added; the plain pink shows where it can't draw | `expo-linear-gradient` (Expo's gradient package: one more native module) |
| **expo-font** | Loads Inter (three weights), Bricolage Grotesque (one) and Playfair Display's italic (one) before the first screen shows, each as one family | Expo's own; SDK 58 loads several weights under one name, so screens just set the weight | Embedding the files with the config plugin only (works on phones but not on the web preview) |
| **Lucide line icons** (pictures, not a package: `assets/images/icons/`, notice in `LICENSE-lucide.txt`) | The thin icons in front of an idea's details on the main screen (people, cost, time, time of day, what to bring, where), in front of New meeting's steps (a party popper, a calendar with a clock, the map pin, the backpack) and its "Custom" tile (a pencil), and before the headings of Check your meeting's parts (a T for the title, a tag, the calendar with a clock, the map pin, a speech bubble with lines), and on the profile (the pencil that changes the name, a tick that saves it, the tag before the interests), 16 to 20 high: seventeen files | The owner's pick (19 December) over the phone's emoji ("it looks cheap") and small 3D Fluent pictures; Check your meeting's from Gemini's direction 1, his pick the same day. Free under the ISC licence (four of them, moon, clock, type and check, from Feather under MIT), which allow bundling them with their notice. Redrawn in the labels' grey with a thinner line; a test checks the colour matches the theme and the files hold only plain shapes | An icon package such as `lucide-react-native` (needs `react-native-svg`, two packages for seventeen icons), `@expo/vector-icons` (a font of thousands), the phone's emoji |
| **expo-image** | Draws the standard coloured Google "G" and the ideas' line icons from SVG files | Expo's own, and it draws SVG on Android, iOS and the web, so no SVG package is added | `react-native-svg` (one more package), a PNG (blurry at some sizes) |
| **React Native Reanimated** (came with the Expo template; unused since the screens were removed on 18 December; the screens' motion uses React Native's own `Animated` and `PanResponder`, decisions of 19 December) | Motion for the screens to come | Runs the motion on the phone's UI thread, so it stays smooth while the app is busy. Expo's default animation library | React Native's built-in `Animated` (less smooth for touch-driven motion), Moti (one more package on top of Reanimated) |
| **react-native-nitro-google-signin** | "Continue with Google": Google's own sign-in sheet inside the app (Android's Credential Manager). Gives the app a token signed by Google, which Supabase checks | Uses Android's current sign-in system and lets us put a nonce (a one-time random value) in Google's token, which Supabase checks, so a copied token is useless without that value (a token copied together with it works until it expires, about an hour; Supabase also accepts a token made without any nonce). MIT licence, about a million downloads a month, no install scripts. Its native code sees every Google token and it has one maintainer, so it is pinned to exactly 2.3.1: read the changes before each update | `@react-native-google-signin/google-signin` (its free version uses Google's older Android sign-in API, which Google has deprecated), signing in through a browser tab (`expo-auth-session` or Supabase's redirect: leaves the app, more steps) |
| **react-native-nitro-modules** | The bridge the Google sign-in package is built on | Required by it. MIT licence. Pinned to exactly 0.37.2, with the package above | Nothing: it comes with the package above |
| **expo-maps** (Google Maps on Android) | The small map in New meeting and Edit meeting where the organiser sets the place (the main screen's map, first across its top and then a strip 100 high, was taken off on 18 December, the owner's ask). On Android it draws Google's own map (the Maps SDK for Android) in a soft pastel style, with the meeting's own pin; "My location", the buttons and the places of shops and stations are off | The owner chose Google Maps (18 December). Expo's own package, made for this SDK, with no location permission unless asked for. Google, a separate company, gets the phone's network address, device details, a random identifier and the area shown (the privacy policy says so); it needs a Google Maps key restricted to Metz (`GOOGLE_MAPS_ANDROID_API_KEY`, never in the JavaScript). On iPhone it would draw Apple Maps, which Metz doesn't use yet, and it has no web version: both show a grey space instead | `react-native-maps` (a community package that also does Google Maps, older, more setup); MapLibre with OpenStreetMap maps (no Google, but a separate map host to choose and pay, and weaker street data in Israel); Mapbox (another company to add) |
| **expo-haptics** | The light "success" tap the phone gives as the tick finishes drawing, after a new account and after posting a new meeting (the owner's ask, 18 December) | Expo's own, made for this SDK. On Android it uses the phone's own "confirm" touch effect (Android 11 and later; the key-press tap on older phones), which follows the phone's touch feedback setting and needs no permission of its own; on iPhone the system's success feedback; in a browser a short buzz where allowed. Nothing leaves the phone | React Native's own `Vibration` (a plain buzz of the motor, not the phone's haptic effects, and Android's guidance is against it for feedback); `react-native-haptic-feedback` (a community package, one more to trust) |
| **expo-localization** | Reads the phone's region setting (for example Israel), so New meeting's map starts on that country when the meeting has no pin and the ideas show their cost in shekels in Israel, and the phone's time zone, which a new meeting is saved in | Expo's own, read on the phone, sends nothing anywhere. Metz never asks where anyone is: the region setting is a setting, not a location | The phone's location (never: Metz asks for no location); JavaScript's `Intl` (less direct: expo-localization reads the setting from the phone itself) |
| **Natural Earth** country outlines (data, not a package: made into `src/features/map/country-areas.json` by `scripts/country-areas.mjs`) | A box around each country's main land (for example mainland France, the 48 US states), so the map starts showing the whole country | Free, public domain, the standard world map data. Only the boxes are kept (237 countries), nothing else | A list typed by hand (mistakes); asking a map service (sends the country to it) |

The Google sign-in package's own table of supported versions stops at React Native 0.87, and Metz is
on 0.88: it is checked in a real Android build before release. Its Expo config plugin is for iOS only
(it needs an iOS setting Metz doesn't have yet), so it isn't in `app.json`; on Android it adds no
permission.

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
| The meeting page's map (phase 4) | Google Maps Platform (New meeting's map and the address look-up are Google's), Mapbox, providers built on OpenStreetMap | Google, as for the rest. The page shows a "Show map" button: Google isn't told about a guest until they tap it |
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
| `react-native-reanimated` | Motion for the screens to come (unused for now) |
| `react-native-worklets` | Runs animation code off the main thread (needed by Reanimated) |
| `@supabase/supabase-js` | Talks to Supabase |
| `expo-crypto` | Encrypts the login session |
| `expo-secure-store` | Keeps the encryption key in the Keychain or Keystore |
| `expo-sqlite` | Holds the encrypted session |
| `react-native-nitro-google-signin` | "Continue with Google" |
| `react-native-nitro-modules` | Needed by the Google sign-in package |
| `expo-dev-client` | Development builds with debugging tools |
| `expo-splash-screen` | The screen shown while the app starts |
| `expo-status-bar` | Controls the phone's status bar. Template |
| `expo-system-ui` | Makes light and dark mode work on Android (`userInterfaceStyle` in `app.json`) |
| `expo-font` | Loads the fonts (Inter, Bricolage Grotesque for titles, Playfair Display for "Hi,") |
| `expo-image` | Draws the Google "G" and the ideas' line icons (SVG files) |
| `expo-haptics` | The light "success" tap with the tick after a new account and a posted meeting |
| `expo-maps` | The small map in New meeting that sets the place (Android) |
| `expo-localization` | Reads the phone's region setting (where New meeting's map starts, and the ideas' currency) and the time zone |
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
