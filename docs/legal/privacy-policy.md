# Metz privacy policy

> **Draft, not in force.** Not reviewed by a lawyer, and not legal advice. Metz is not published and
> collects nothing from anyone yet. Values in `[[double brackets]]` are filled in before launch.
> Kept in line with [`data-inventory.json`](data-inventory.json) by a test.

**Last updated:** 2026-12-19 · **In force from:** [[EFFECTIVE_DATE]]

Metz turns one sentence into one link with everything about a meeting. An organiser describes the
meeting, Metz's AI can fill in the details, and whoever has the link sees them. This policy explains what we
collect, why, who sees it, how long we keep it, and what you can do about it.

## The short version

- We collect only what Metz needs to work and to keep people safe.
- We never sell your data, show ads, or use analytics or tracking tools.
- **Meetings are shared by link only.** Nobody can search for them. But anyone who has a link, including
  someone it was forwarded to, sees that meeting's page, and the names of the guests who are coming.
- **We never ask where you are.** The only place we store is the meeting's, typed by the organiser.
- A meeting's page stops working 1 day after the meeting, and everything about it is deleted 30 days
  after.
- When an organiser uses the AI, their sentence and the meeting's details go to **Anthropic**, the
  company whose AI fills them in. An organiser who types the details by hand sends nothing to Anthropic.
- You can see, correct, get a copy of and delete your data.
- Organisers must be **at least 16**. Guests need no account.

## Who is responsible for your data

Metz is run by **Artem Scherban**, an individual in Israel. He decides how your data is used. In legal
terms he is the "database controller" under Israel's Privacy Protection Law and the "controller" under
the EU's and the UK's General Data Protection Regulation (GDPR).

Contact for anything about your privacy, safety or this policy: **ytevil68@gmail.com**

## Organisers and guests

- **Organisers** have an account. They create meetings and share their links.
- **Guests** open a link, in the app or in a browser. They need no account. A guest can tap "I'm coming"
  and type a name.

## What we collect, and why

> Everything in this table except the login session on your phone is planned: the app doesn't collect
> it yet. Before launch, the table must match exactly what the app does.

The "legal basis" column is the reason the GDPR allows each use, for people in the EU and the UK.
"Legitimate interest" means a reason of ours that we have weighed against your privacy.

| Data | Why we need it | Legal basis | Who can see it | How long we keep it |
|---|---|---|---|---|
| **Email address** (organisers) | To sign you in, confirm your account, reset your password, tell you when your password is set or changes, and contact you about safety or your account | Our agreement with you (contract) | Only you and Metz | Until you delete your account, and for up to a day after that in our copy of the sign-in records (see technical logs). If you start signing up and don't finish, within 3 days; if you're under 16, from our database within 10 minutes, except a record of something we did to your sign-up with our own tools, which keeps it for up to a day (our service providers' logs keep a copy as long as they keep logs: see technical logs) |
| **Password** (organisers who sign up with email) | To sign you in. Stored only as a one-way hash: nobody, including us, can read it. An account made with Google has no password | Contract | Nobody | Until you delete your account. If you start signing up and don't finish, within 2 days; at once if you're under 16 |
| **Account ID** (organisers) | A random number that links your account to the meetings you organise. With it we keep when your account was made, which your account shows you as "Member since" | Contract | Only Metz | Until you delete your account. If you're under 16, within 10 minutes (our sign-in records keep it longer: see technical logs) |
| **Google account ID** (organisers who sign in with Google) | To sign you in with Google, and to check it's you before you delete an account made with Google. We keep the number Google gives your Google account, whether Google says your email is verified, and which Google service issued it. Google also sends your name and the address of your profile picture: we don't keep them (our database drops them before saving anything, and the app's first session holds them only until it is refreshed, straight after you sign in; if that refresh fails, the app drops the session and you sign in again). Supabase's own logs of sign-ins keep the name as Google sent it, for as long as they keep logs (see technical logs) | Contract | Only Metz | Until you delete your account. If you start signing up and don't finish, within 3 days; if you're under 16, within 10 minutes |
| **Age check** (organisers) | To check that you are at least 16. We ask your date of birth when you sign up, check it, and don't store it: we keep only that you passed the check, and when | Our legitimate interest in enforcing the minimum age | Nobody | The record that you passed: until you delete your account |
| **Terms you accepted** (organisers) | To record which version of the terms and guidelines you accepted, and when | Our legitimate interest in being able to show what was agreed, and contract | Only Metz | Until you delete your account |
| **Display name** (organisers) | To show guests who invited them | Contract | Anyone with the link to a meeting you organise, until that page closes | Until you delete your account |
| **Your interests** (organisers who choose them) | To suggest ideas for meetings on the main screen. You choose what you like to do from a fixed list (such as food, coffee, sport, board games, the beach or study), after signing up or later in your account, or skip it. Nothing is typed, and the list has nothing about health, religion, politics or anything as personal. The ideas are written into the app, so your interests go to no one else, not even the AI | Your consent: you choose them yourself, and can change or clear them at any time in your account | Only you and Metz | Until you change or clear them, or delete your account |
| **Sentences you write for the AI** (organisers) | To fill in a meeting's details from one sentence, and to change them when you write what to change. You can fill in the details yourself instead, and then nothing about the meeting goes to Anthropic | Contract | Nobody at Metz reads them. They go to Anthropic only to fill in or change the details | Not stored by Metz: used once, then discarded. Anthropic keeps them as its terms say: [[ANTHROPIC_RETENTION]] |
| **Meeting details** | To show guests everything about the meeting: title, date and time (with the time zone), what kind of meeting it is (such as food and drinks, sport or a party), a short summary for guests, and whether the link works. When the organiser uses the AI, it picks the kind and writes the summary, which is marked as written by AI until the organiser edits it; when the organiser changes another detail by hand, the app asks them to check the summary still fits | Contract | The organiser, and anyone with the meeting's link, until the page closes. After that, only the organiser, in the app | The page stops working 1 day after the meeting. Everything is deleted 30 days after the meeting, or sooner if the organiser deletes the meeting or the account. We keep it those 30 days so the organiser can look back at the meeting, and so a report about it can still be checked |
| **Meeting place** | To show guests where the meeting is, on a map when they tap "Show map", and let them open it in a maps app. It is the place the organiser sets (its name, its address, and its point on a map, from the address or from a tap on the small map in New meeting), never anyone's own location | Contract | The organiser, and anyone with the meeting's link, until the page closes. After that, only the organiser, in the app | As meeting details |
| **Guest names** | To show who is coming. With each name we keep when it was added, and a scrambled copy of a random key made for that one name and saved on the guest's phone or browser, so they can take the name back. Names that look like a phone number or a link are refused | Your consent: you add your name yourself, and can take it back at any time | **Everyone with the meeting's link**, including the organiser, until the page closes. After that, only the organiser, in the app | Until 30 days after the meeting, or sooner if you take your name back (from the same phone or browser, even after the page has closed), the organiser removes it, or the meeting is deleted. Longer only if the name is part of a report (see below) |
| **Notification address** (organisers) | To tell you when someone new is coming to your meeting. The address is made by Expo and Google (Firebase) for your phone's copy of Metz. The notification never includes a name or the meeting's title | Contract (the notifications you turned on) | Nobody | Until you sign out, turn notifications off, or delete your account |
| **Reports and moderation decisions** | To keep people safe, enforce our rules, and handle legal claims and police requests. A report includes the reason, what the reporter wrote, and a copy of the reported meeting (which can include guests' names), so deleting the meeting doesn't delete the evidence. A reporter can add an email address to hear what we decided; it's optional | Our legitimate interest in safety, and legal obligation where the law requires us to keep or hand over data | Only Artem Scherban, who moderates Metz. We don't tell the organiser who reported a meeting, unless the law requires it | 1 year after the case is closed, or longer only while a legal claim or a police request needs it. We keep this after a meeting or account is deleted, for this reason only |
| **Ban records** | To stop someone whose account we closed for breaking the rules from signing up again. We keep a scrambled copy of the account's email address, and when and why it was closed | Our legitimate interest in safety | Only Artem Scherban | [[BAN_RETENTION]]. We keep this after the account is deleted, for this reason only |
| **Limit counters** | To stop spam and abuse, with daily limits on AI use, new meetings, guest names and reports. Counted per account (each day, at most 10 uses of the AI, 5 new meetings and 20 map look-ups, each an address turned into a point or a tap on the map turned into an address), or for someone without an account, per scrambled copy of their network (IP) address | Our legitimate interest in security | Nobody | 7 days |
| **Maps in the app** (organisers, in the Android app) | To draw the small map in New meeting and Edit meeting where you set the meeting's place. While one shows, Google's map component in the app (the Maps SDK for Android) sends Google, as Google describes it: your phone's network (IP) address, details of your phone (model, Android version) and of the map component, a random identifier the map component makes to count its users, crash reports from its own code, and how you move and zoom the map, so the area it shows. The map starts on the meeting's own place; with none, it starts on the country your phone's region setting names. Google also learns where you tap on New meeting's map. It never gets your phone's own location (its GPS or location settings): Metz turns off Google's "My location" and has no location permission. Like any internet service, Google can still estimate a rough area, such as your city, from your network address, and it learns the area the map starts on: the area around the meeting's place, or the country. The iPhone and web versions show no map and send nothing | Our legitimate interest in showing the map where you set the meeting's place | Google, a separate company that decides itself how to use it, under the [Google Privacy Policy](https://policies.google.com/privacy). Metz never receives it | Metz keeps none of it. Google keeps it as its privacy policy says |
| **Technical logs** (your network (IP) address, your type of device or browser, and the time of each request or sign-in) | To keep the service secure, stop abuse and fix errors | Our legitimate interest in security | Only Metz, the companies that host it (Supabase and [[WEB_HOST]]), and Google if you tap "Show map" on a meeting's page | Request logs: as long as each host keeps them, [[LOG_RETENTION]]. Sign-in records: [[SIGN_IN_RECORD_RETENTION]] in our hosts' own logs, which also keep the name Google sends when you sign in with Google. The copy in our database (what you did, when, with your email): for up to a day after you delete your account (if you're under 16, the records of what you did go within 10 minutes of our refusal). When we change or delete an account with our own tools, the record of it keeps the account's email for up to a day after the account is deleted, then only what was done, when, and the account's random number, kept [[DB_SIGN_IN_RECORD_RETENTION]]. Our database keeps no network address and no type of device: the copy of the sign-in records, and the list of the phones you're logged in on, are saved without them |
| **Emails you send us** | To answer your questions, requests and reports | Our legitimate interest in answering you, and legal obligation for privacy requests | Only Metz | 2 years after the conversation ends |
| **Login session on your phone** (organisers) | To keep you signed in. It stays on your phone, encrypted with a key kept in your phone's secure storage | Contract | Nobody | Until you sign out or remove the app |
| **Google sign-in data on your phone** (organisers who sign in with Google) | To sign you in with Google. Google's sign-in component in the app keeps, encrypted on your phone, your email, your Google account's number, your name and the address of your picture | Contract | Nobody | The sign-in token: deleted straight after each sign-in. The rest: until you log out of Metz or delete your account on that phone, a Google sign-in there fails or is refused, or you remove the app. If you're logged out another way (for example "Log out everywhere" on another phone), it stays until you next log out of Metz on that phone, or remove the app |

**Backups.** Supabase keeps encrypted backups of our database so data can be recovered after a failure.
Data you delete stays in them until they are replaced, within [[BACKUP_RETENTION]]. If we ever have to
restore a backup, we delete again everything that had been deleted since it was made.

**What we never collect:** your location, your contacts, your photos, your browsing, or anything for
advertising. Metz doesn't ask for your phone's location permission at all, and Google's map in the app
never gets your phone's own location either (though, like any internet service, Google can estimate a rough
area such as your city from your network address: see the maps in the app, above).

**Think before you share.** A meeting's page shows its place and time, and the names of the guests, to
everyone with the link. Share links only with people you'd invite. Organisers can turn a link off or
replace it at any time. Guests can use a nickname.

## Do you have to give us this data?

There is no law that requires you to give us any of it. But Metz can't work without some of it:

- **To be an organiser:** an email address, a password, your date of birth (checked, not stored), a
  display name, and accepting the terms. Without them you can't sign up. If you choose to sign in with
  Google instead of a password, Google sends us your email address and your Google account's number.
- **Collected automatically** from everyone who uses the app or opens a meeting page, guests included:
  technical logs and limit counters. Metz can't run safely without them. In the Android app, New meeting
  and Edit meeting also show Google's map, which sends Google what the table lists under "Maps in the app".
- **Optional:** everything else. Guests don't have to add a name; organisers don't have to use the AI
  (then nothing about their meeting goes to Anthropic), choose their interests, or turn on
  notifications.

## Who receives your data

- **Other people** see only what the table above says they can see.
- **Companies that work for us**, only on our instructions, under data processing agreements:
  - **Supabase** (Supabase, Inc.) hosts our database and login. Your data is stored in
    [[SUPABASE_REGION]]. Supabase uses its own subprocessors (such as Amazon Web Services).
  - **Anthropic** (Anthropic, PBC) runs Claude (Claude Haiku 5.5), the AI that turns an organiser's sentence into the
    meeting's details, changes them when asked, picks what kind of meeting it is, and writes the summary for guests. It receives the
    sentence and the meeting's details, only when the organiser uses the AI. It never receives the names
    guests add, but a sentence can contain names the organiser writes in it, such as a friend's.
  - **Expo push service** (650 Industries, Inc.) and **Google (Firebase Cloud Messaging)** deliver
    notifications to organisers' phones.
  - **[[WEB_HOST]]** serves the meeting pages and this policy on the web.
  - **[[EMAIL_SERVICE]]** sends the sign-up and password emails.
- **Our email provider, Google (Gmail)**, receives the emails you send to our contact address. For now
  this is a personal Gmail account under Google's own terms, without a data processing agreement. We plan
  to move to a business mailbox that has one.
- **Google (Sign in with Google)**, only if you choose to sign in with Google. Your Google account is
  between you and Google, under Google's own terms and privacy policy: Google confirms who you are and
  sends us your email address, whether it has verified it, and your Google account's number (also your
  name and the address of your profile picture, which we don't keep). Google learns that you use Metz.
  If your email already has a Metz account, signing in with Google adds Google to that account only
  when Google runs the address (a Gmail address, or one of an organisation that uses Google
  Workspace); otherwise we refuse, and you log in with your password. No other Google account, and
  no other way to sign in, can be added to your account. When you log out of Metz on your
  phone or delete your account there, the app asks Google to forget Metz's access to your Google
  account. You can also remove it yourself in your Google account's settings.
- **Google Maps Platform (Google LLC)**, as a separate company under its own terms and the Google
  Privacy Policy, not on our instructions. In the Android app, New meeting and Edit meeting show a Google map, and
  Google receives what the table lists under "Maps in the app". Our server sends Google a meeting's address, and nothing about the
  organiser, to find its point on the map, before the meeting is posted: when the organiser has typed it
  and leaves the address box, when the AI fills it in from their sentence, before posting if it changed
  since, and each time Edit meeting opens for a meeting that has an address but no point (each of
  these counts in the 20 a day). When the organiser taps the map in New meeting or Edit meeting, our
  server sends Google that point alone, to find its address. We keep the point at most 30 days after it
  was set. On a meeting's page, Google draws the map; the page shows the address and a
  "Show map" button, and doesn't contact Google about a guest until the guest taps that button. Then
  Google receives the guest's network (IP) address and browser, as any website does.
- **Google Maps or Waze**, only if you tap the button to open the place there. From then on their own
  privacy policies apply.
- **The police or a court**, when the law requires it, or when someone's life or safety is in danger.

We don't sell, rent or trade your data, and we don't share it with advertisers or data brokers.

## Children and teens

- **Organisers must be at least 16.** We check the date of birth when you sign up, in the app and
  again on our server, also when you sign in with Google (Google then gives us your email and your
  Google account's number before we ask your date of birth). If you're younger, we refuse, and delete your
  email and password (or Google account ID) from our database within 10 minutes, except a record of something we did to your sign-up with our own tools,
  which keeps the email for up to a day (our service providers' logs keep a copy of the email for as
  long as they keep logs). We also delete accounts that belong to someone younger.
- **Guests need no account**, so we don't know their age. A guest can be a child. That's why we keep
  little about guests: the name they add, when, and a scrambled copy of a random key; a daily count of
  names added, kept 7 days, under a scrambled copy of their network (IP) address; anything they write in
  a report; and, as for every website visitor, technical logs (kept [[LOG_RETENTION]]). It's also why
  Metz refuses names that look like a phone number or a link, and has no messages, uploads or profiles.
- Our [child safety standards](child-safety-standards.md) explain how we prevent and handle child sexual
  abuse and exploitation.
- **Parents and guardians** can write to ytevil68@gmail.com to remove their child's name from a meeting,
  or to ask us to close the account of an organiser under 18. So that nobody can pretend to be a parent,
  we confirm a request to close an account through the account's own email address, unless a child's
  safety means we act at once.

## How we protect your data

- Everything between the app, the web pages and our servers is encrypted in transit (HTTPS).
- An organiser's login session is encrypted on their phone.
- Our database checks who is asking before it returns or changes anything. It is designed so that a
  meeting can be opened only with its link, and only its organiser can change it, even with a modified
  app.
- Meeting links are long and random, so they can't be guessed. Search engines are asked not to list
  meeting pages.
- Only Artem Scherban has administrative access to the data.

No system is perfectly secure. If a breach puts you at risk, we will tell you and the authorities as the
law requires.

## Your rights

You can, at any time:

- **See** the data we hold about you, and get a copy.
- **Correct** data that is wrong, incomplete, unclear or out of date.
- **Delete** your account and its data, inside the app or as described in
  [how to delete your account](account-deletion.md). Guests can take their name back from the same
  phone or browser, even after the meeting's page has closed.
- **Withdraw consent** you gave, without affecting what happened before.
- **Complain** to Israel's Privacy Protection Authority (the Ministry of Justice), or to the data
  protection authority where you live.

If you live in the EU or the UK you also have the right to restrict some uses of your data, and to
receive it in a format a computer can read.

**Your right to object.** If you live in the EU or the UK, you can object at any time to the uses of your
data that rely on our legitimate interest (see the table). We then stop, unless we have compelling
reasons, such as keeping people safe or a legal claim.

Write to ytevil68@gmail.com. We answer within 30 days, and may ask you to confirm your identity first.
For a guest's name, we may ask for the meeting's link, the name, and when you added it, so we remove the
right one.

## Messages we send you

We send organisers only messages about their account, their meetings and safety, and the notifications
they turned on. We will never send you marketing messages unless you separately agree to receive them,
and you can stop them at any time.

## AI and automated decisions

Metz's AI only fills in and changes a meeting's details and writes a summary, from what the organiser
wrote, and only when the organiser chooses to use it. The organiser checks every detail before posting, and is responsible for it. A summary written by
the AI is marked as such until the organiser edits it. Metz makes no decisions about you that are based only on automated processing
and that have legal or similarly significant effects.

## Where your data is processed

Metz is run from Israel. Your data is stored with Supabase in [[SUPABASE_REGION]]. Anthropic, Expo,
Google, [[WEB_HOST]] and [[EMAIL_SERVICE]] may process data in the United States and
other countries. The European Union recognises Israel as protecting personal data adequately. For data
that goes to countries without such recognition: [[TRANSFER_SAFEGUARDS]].

## If you live in the EU or the UK

Our representative in the EU under the GDPR (and our legal representative under the EU's Digital
Services Act, if it requires one) is [[EU_REPRESENTATIVE]]. Our representative in the UK is
[[UK_REPRESENTATIVE]]. Our point of contact under the EU's Digital Services Act: [[DSA_CONTACT]].

## Changes to this policy

When we change this policy, we update the date at the top. If a change matters to you, we tell
organisers in the app at least 30 days before it takes effect, unless the law or someone's safety requires
it sooner.

## Contact

Artem Scherban, Israel · ytevil68@gmail.com
