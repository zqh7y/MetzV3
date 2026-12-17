# Risk assessment (data protection impact assessment)

> **Draft.** Internal, not published. Not reviewed by a lawyer. Metz shares meeting places and guests'
> names with whoever has a link, and its guests may be children, so a full impact assessment is likely
> expected before launch in the EU and the UK (GDPR Art. 35). This is its starting point. Review it
> before launch, and whenever a feature changes what data is collected or who sees it.

**Last updated:** 2026-12-17

## What Metz does with data

An organiser (16 or older, with an account) writes one sentence about a meeting. Claude, Anthropic's AI,
turns it into the meeting's details. The organiser checks them, posts, and shares the meeting's link.
Whoever has the link sees the meeting's page, in the app or a browser, and can add a name to say they're
coming; everyone with the link sees the names. The organiser gets a notification without names. The page
closes 1 day after the meeting; everything is deleted 30 days after. The data is listed in
[`data-inventory.json`](data-inventory.json).

## Is it necessary and proportionate?

- Only the data the inventory lists, each with a stated purpose. No advertising, analytics or tracking.
- No location permission: the only place stored is the meeting's, typed by the organiser.
- Guests need no account; we keep only the name they type, when, and a random key to take it back (plus
  the short technical logs every website visitor leaves). A name can't contain a phone number or a link.
- The date of birth is checked at sign-up and not stored.
- The organiser's sentence is used once and not stored by Metz. Nothing goes to the AI company unless the
  organiser uses the AI.
- The map company hears nothing about a guest until the guest taps "Show map".
- Short retention: a page closes a day after the meeting; everything is deleted 30 days after.
- No messages, no photos, no profiles, no search.

## Risks and how we reduce them

| Risk | Who it harms | How likely, how bad (before) | What reduces it | Left over |
|---|---|---|---|---|
| **A forwarded link shows strangers where and when a group meets, and who is coming** | Organisers and guests | Likely, serious | The owner chose to show names to everyone with the link. Guests are warned before adding a name and can use a nickname or take it back; organisers can turn a link off or replace it; the page closes a day after; links can't be guessed; search engines are asked not to list pages; chat previews show no details | **Medium.** The owner's decision; the alternative (names only for the organiser) would lower it |
| **An adult uses a meeting link to reach a child** | Guests under 18 | Possible, catastrophic | Metz has no messages; guest names can't contain a phone number or a link; no uploads; little is kept about guests; the AI is instructed to refuse content that targets minors; reports about children first; [child safety standards](child-safety-standards.md) | Low to medium. The contact itself happens outside Metz, where the link was sent, or through a meeting's text, which can be reported |
| **A meeting goes wrong in person** (assault, robbery, harassment) | Anyone at a meeting | Possible, severe | Meetings among people the organiser invites; safety advice; report button on every page; emergency numbers in the terms | Medium. Metz can't control what happens offline |
| **A home address is spread** (a meeting at someone's home, in a forwarded link) | Whoever lives there | Possible, serious | Organisers are told who sees the page and asked not to post others' addresses without permission; link off or replace; short page life | Medium. The owner chose to allow meetings at homes |
| **A guest who is a child shows their name** | Guests under 18 | Likely, moderate | The notice before adding a name; nicknames; no phone numbers or links in names; take it back at any time; parents can ask us to remove it; deleted 30 days after | Low to medium. To confirm with the lawyer |
| **The AI gets a detail wrong** (time, date, address) | Guests, organisers | Likely, moderate | The organiser checks every field before posting; the AI never posts by itself; the summary is marked as written by AI | Low |
| **Someone tricks the AI** (instructions hidden in the sentence) | Guests, Metz | Possible, moderate | The AI has no tools and sees no other data; its answer must fit a fixed form, checked again before saving; the organiser reviews it; guests' text never goes to the AI | Low |
| **Organisers aged 16-17 sign up without a parent** | Organisers aged 16-17 | Likely, moderate | The owner chose no parent step. 16 is the GDPR's highest age of digital consent; the lawyer checks Israel's Capacity Law before launch | Low to medium. To confirm with the lawyer |
| **What a page shows reveals religion, health or sexual orientation** (a religious event, a support group) | Organisers and guests | Possible, serious | Only people with the link see it; nicknames; short page life; never used for anything else | Low to medium |
| **Evidence lost** (an abuser deletes a meeting before a report is reviewed) | Victims | Possible, serious | A report keeps a copy of the reported meeting, separate from the account | Low |
| **A data breach** | Everyone | Unlikely, serious | Deny by default; row level security on every table; tests; only the public key in the app; encrypted session; secret scanning; [incident plan](security-and-incidents.md) | Low |
| **Spam, scams, offensive names, or an AI bill run up by abuse** | Organisers, Metz | Likely, moderate | Confirmed email to organise; daily limits on AI, meetings and names; organisers remove names; reports; bans | Low to medium |
| **Someone under 16 becomes an organiser** | The child | Possible, moderate | Age check at sign-up, in the app and the database; a sign-up refused for age is deleted at once, and the copy of its sign-in records in our database within 10 minutes (a record made with our own tools loses the email the following night); the app will remember the refusal on the phone (with the account screens, not built yet); accounts closed when found; parents can contact us | Medium. Age can be faked: someone refused can sign up again with another date, on another phone or after reinstalling |
| **Someone takes over an organiser's account through the login service** (guessing an emailed code, talking the owner into reading one out, signing up someone's email before they do, or using a stolen session) | Organisers, and the guests on their meetings | Possible, serious | 8-digit codes valid 10 minutes; Supabase Auth limits each IP address to 30 code checks per 5 minutes; sign-up asks for a code before any password, which wipes a password someone else gave the email first; the phone keeps only password sessions, and changing the password from one needs the current password; deleting needs the password again and a live session; an email on every password change; every code email says, before the code, never to share it and that Metz never asks for it; a captcha before real sign-ups | Low to medium. Supabase Auth doesn't lock a code after wrong guesses: someone with thousands of IP addresses could still guess, slowly, while the owner receives a reset email for every new code. The per-address limits were never seen working (the local Auth server doesn't apply them): check on the hosted project before launch that they apply, and can't be dodged by claiming another address. Someone who reads out a code to a person pretending to be Metz can lose the account |
| **Someone finds out whether an email has a Metz account** | Organisers | Likely, moderate | The app shows the same thing either way; Supabase Auth's limits per IP address; a captcha before real sign-ups | Medium. Supabase Auth's answers differ in their details and timing, so someone calling it directly can tell. And anyone with an account can ask its "change email" endpoint about any address, as often as they like: no captcha or limit covers it, and no email is sent. Its settings can't change that; what it reveals is only whether an email is registered |
| **The sign-up emails are used against strangers, or used up** (codes sent to people who didn't ask; the email allowance used up so real sign-ups and password resets stop) | People who get unwanted emails; organisers | Possible, moderate | Codes only, no links; Supabase Auth's limits per IP address and per project; a captcha before real sign-ups; an alert on how many emails are sent | Low to medium |
| **One person runs everything** (moderation backlog, lost access) | Everyone | Likely as Metz grows | Plan for help with moderation before growth; two-factor sign-in; recovery plan | Medium |

## Conclusion

The link-only concept removes most of the risks of the old idea (strangers finding each other, location
history, private messages). The risks left are mostly about forwarded links: what a page shows, and to
whom. Two of them follow the owner's decisions (guests' names visible to everyone with the link, and
meetings at homes allowed) and are recorded in [`docs/project/decisions.md`](../project/decisions.md).
Before launch, with the lawyer: confirm the guest-name notice is enough for guests who may be children,
and what organisers aged 16 and 17 need under Israeli law and in other countries.
