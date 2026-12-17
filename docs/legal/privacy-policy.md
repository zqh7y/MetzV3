# Metz privacy policy

> **Draft, not in force.** Not reviewed by a lawyer, and not legal advice. Metz is not published and
> collects nothing from anyone yet. Values in `[[double brackets]]` are filled in before launch.
> Kept in line with [`data-inventory.json`](data-inventory.json) by a test.

**Last updated:** 2026-12-17 · **In force from:** [[EFFECTIVE_DATE]]

Metz is an app for meeting people near you, in real life. This policy explains what we collect, why,
who sees it, how long we keep it, and what you can do about it. We wrote it to be read, not skimmed past.

## The short version

- We collect only what Metz needs to work and to keep people safe.
- We never sell your data, show ads, or use analytics or tracking tools.
- We store where meetings are, not where you are, and we delete the details of past meetings 90 days
  after they happen.
- You can see, correct, get a copy of and delete your data. Deleting your account deletes your data,
  except a few things we keep for safety or the law, for a limited time (listed below).
- Metz is for people aged at least 13. If you are under 18, you need a parent's or guardian's permission.

## Who is responsible for your data

Metz is run by **Artem Scherban**, an individual in Israel. He decides how your data is used. In legal
terms he is the "database controller" under Israel's Privacy Protection Law and the "controller" under
the EU's General Data Protection Regulation (GDPR).

Contact for anything about your privacy, safety or this policy: **ytevil68@gmail.com**

## What we collect, and why

> Everything in this table except the login session on your phone is planned: the app doesn't collect
> it yet. Before launch, the table must match exactly what the app does.

The "legal basis" column is the reason the GDPR allows each use, for users in the EU. "Legitimate
interest" means a reason of ours that we have weighed against your privacy.

| Data | Why we need it | Legal basis | Who can see it | How long we keep it |
|---|---|---|---|---|
| **Email address** | To sign you in, confirm your account, reset your password, and contact you about safety or your account | Our agreement with you (contract) | Only you and Metz | Until you delete your account |
| **Password** | To sign you in. Stored only as a one-way hash: nobody, including us, can read it | Contract | Nobody | Until you delete your account |
| **Account ID** | A random number that links your account to what you do in the app | Contract | Only Metz | Until you delete your account |
| **Date of birth** | To check the minimum age and to give users under 18 extra protection | Our legitimate interest in keeping minors safe and enforcing the minimum age | Only Metz. Others may see whether you are a teen or an adult, never your date of birth | Until you delete your account |
| **Terms you accepted** | To record which version of the terms and guidelines you accepted, and when | Our legitimate interest in being able to show what was agreed, and contract | Only Metz | Until you delete your account, then 7 years, the usual time limit for legal claims in Israel |
| **Display name** | To show others who is organising or coming to a meeting | Contract | People who see your meetings or your profile | Until you delete your account |
| **Approximate location** | To show meetings near you. Only if you allow location access; you can say no and search by area instead | Your consent, which you can withdraw in your phone's settings | Nobody. It is never stored in our database and never shown to anyone | Not stored in our database. Supabase's request logs may hold it briefly (see Technical logs) |
| **Meetings you create** | To publish your meeting (its title, description, time and place) so people can join | Contract | People of your age group (teens or adults): nearby users for a public meeting, only people with the link for a private one | Until 90 days after the meeting, or until you delete it or your account, if sooner |
| **Meetings you join** | To show who is coming, count people towards a meeting's minimum, and work out your show-up record | Contract | The organiser and the others in that meeting | 90 days after the meeting, or until you delete your account, if sooner. After that only the totals in your show-up record remain |
| **Show-up record** | To show how reliably you turn up to meetings you join. Only totals, not which meetings | Contract | You and Metz. If other people will see it (for example as a badge), we will say so here first | Until you delete your account |
| **Messages in meeting discussions** | To let people in a meeting talk to each other | Contract | The people in that meeting | Until the meeting's details are deleted (90 days after it) or your account is |
| **Reports, blocks and moderation decisions** | To keep people safe, enforce our rules, and handle legal claims and police requests. A report includes a copy of what was reported, so deleting it doesn't delete the evidence | Our legitimate interest in safety, and legal obligation where the law requires us to keep or hand over data | Only the people who moderate Metz. We don't tell the person you report who reported them, unless the law requires it | 1 year after the case is closed, or longer only while a legal claim or a police request needs it. We keep this after an account or meeting is deleted, for this reason only |
| **Technical logs** (such as your IP address, the type of device and the time of a request or sign-in) | To keep the service secure, stop abuse and fix errors | Our legitimate interest in security | Only Metz and Supabase | Request logs: as long as Supabase keeps them, [[LOG_RETENTION]]. Sign-in records: [[SIGN_IN_RECORD_RETENTION]] |
| **Emails you send us** | To answer your questions, requests and reports | Our legitimate interest in answering you, and legal obligation for privacy requests | Only Metz | 2 years after the conversation ends |
| **Login session on your phone** | To keep you signed in. It stays on your phone, encrypted with a key kept in your phone's secure storage | Contract | Nobody | Until you sign out or remove the app |

**Backups.** Supabase keeps encrypted backups of our database so data can be recovered after a failure.
Data you delete stays in them until they are replaced, within [[BACKUP_RETENTION]]. If we ever have to
restore a backup, we delete again everything that had been deleted since it was made.

**What we never collect:** your contacts, photos you haven't chosen to share, your browsing, your precise
location, a lasting record of the places you've been, or anything for advertising.

**Sensitive information.** Which meetings you join can reveal things like your religion, health or
sexual orientation. We treat it as sensitive: it is never shown to anyone outside that meeting, and never
used for anything except running the meetings you chose to join.

## Do you have to give us this data?

There is no law that requires you to give us any of it. But Metz can't work without some of it:

- **Needed to have an account:** email address, password, date of birth, display name, and accepting
  the terms. Without them you can't sign up.
- **Optional:** approximate location (you can search by area instead), and everything you choose to
  post. Without them, the parts of Metz that use them won't work for you.

## Who receives your data

- **Other Metz users** see only what the table above says they can see.
- **Supabase** (Supabase, Inc.) hosts our database, login and file storage, and processes your data
  only on our instructions, under a data processing agreement that includes the EU's standard
  contractual clauses (contract terms the EU approved for protecting data sent outside it). Your data
  is stored in [[SUPABASE_REGION]]. Supabase uses its own subprocessors (such as Amazon Web Services) to
  run its service, and may process some data in other countries under the same agreement.
- **Google (Gmail)** receives the emails you send to our contact address.
- **The police or a court**, when the law requires it, or when someone's life or safety is in danger.

We don't sell, rent or trade your data, and we don't share it with advertisers or data brokers.

## Children and teens

- Metz is for people aged **at least 13**. We ask for your date of birth when you sign up, and we delete
  accounts that belong to someone younger.
- **If you are under 18**, you need a parent's or guardian's permission to use Metz.
- **Teens and adults use Metz separately.** Users aged 13 to 17 see only meetings, profiles and
  discussions of their own age group, and adults only those of adults. A teen's profile shows only their
  display name, and the exact place of a teen meeting is shown only to the people who joined it. When a
  teen turns 18, they move to the adult side.
- The other protections for users under 18 are in our [child safety standards](child-safety-standards.md).
- **Parents and guardians** can write to ytevil68@gmail.com to close or delete their child's account.
  To protect teens from someone pretending to be their parent, we confirm the request through the
  account's own email address before acting, and we give a copy of a teen's meetings or messages to
  someone else only where the law requires it.

## How we protect your data

- Everything between the app and our servers is encrypted in transit (HTTPS).
- Your login session is encrypted on your phone.
- Our database checks who is asking before it returns or changes anything. It is designed so that one
  user can't read another user's private data, even with a modified app.
- Only Artem Scherban has administrative access to the data.

No system is perfectly secure. If a breach puts you at risk, we will tell you and the authorities as the
law requires.

## Your rights

You can, at any time:

- **See** the data we hold about you, and get a copy.
- **Correct** data that is wrong, incomplete, unclear or out of date.
- **Delete** your account and its data, inside the app or as described in
  [how to delete your account](account-deletion.md).
- **Withdraw consent** you gave (for example, location access), without affecting what happened before.
- **Complain** to Israel's Privacy Protection Authority (the Ministry of Justice), or, if you live in the
  EU, to your local data protection authority.

If you live in the EU you also have the right to restrict or object to some uses of your data, and to
receive it in a format a computer can read.

Write to ytevil68@gmail.com. We answer within 30 days, and may ask you to confirm your identity first.

## Messages we send you

We send only messages about your account, your meetings and safety. We will never send you marketing
messages unless you separately agree to receive them, and you can stop them at any time.

## Automated decisions

Metz makes no decisions about you that are based only on automated processing and that have legal or
similarly significant effects. If Metz ever works something out about you automatically that limits what
you can do (for example a trust level from your show-up record), we will explain it here first, and you
can ask a person to review it.

## Where your data is processed

Metz is run from Israel. Your data is stored with Supabase in [[SUPABASE_REGION]]. The European Union
recognises Israel as protecting personal data adequately. Where data goes to other countries, such as
the United States, it is protected by the standard contractual clauses in Supabase's agreement.

## If you live in the EU

[[KEEP_ONLY_IF_OFFERED_IN_THE_EU]] Our representative in the EU under the GDPR is [[EU_REPRESENTATIVE]].
Our legal representative and point of contact under the EU's Digital Services Act: [[DSA_CONTACT]].

## Changes to this policy

When we change this policy, we update the date at the top. If a change matters to you, we tell you in the
app at least 30 days before it takes effect, unless the law or someone's safety requires it sooner.

## Contact

Artem Scherban, Israel · ytevil68@gmail.com
