# Risk assessment (data protection impact assessment)

> **Draft.** Internal, not published. Not reviewed by a lawyer. Metz meets at least two of the EU's
> criteria for a full impact assessment (location data, and users under 18), so one is expected before
> launch if Metz is offered in the EU (GDPR Art. 35). This is its starting point. Review it with the
> concept, before launch, and whenever a feature changes what data is collected or who sees it.

**Last updated:** 2026-12-17

## What Metz does with data

People create meetings at a place and time, others nearby find and join them, and the people in a
meeting talk in its discussion. The data is listed in [`data-inventory.json`](data-inventory.json).

## Is it necessary and proportionate?

- Only the data the inventory lists, each with a stated purpose. No advertising, analytics or tracking.
- Location is approximate, used only to search, and never stored: we store where meetings are, not where
  people are, and the details of past meetings are deleted 90 days after they happen.
- Date of birth is the minimum needed to enforce the age rules. No ID documents.
- Everything has a retention period, and deleting an account deletes its data.

## Risks and how we reduce them

| Risk | Who it harms | How likely, how bad (before) | What reduces it | Left over |
|---|---|---|---|---|
| **An adult uses Metz to reach a minor** (grooming, sexual abuse) | Users aged 13 to 17 | Possible, catastrophic | Teens and adults in separate spaces; no private messages for teens; teen profiles show only a name; exact place of a teen meeting only for those who joined; reports about minors first; adults found in the teen space banned and reported; [child safety standards](child-safety-standards.md) | **High.** An adult can lie about their age; a date of birth can't prove it. The main reason an 18+ minimum is still recommended |
| **A meeting goes wrong in person** (assault, robbery, harassment) | Any user | Possible, severe | Public places only; safety advice; report and block; show-up record; people meet in groups; moderation | Medium. Metz can't control what happens offline |
| **Someone is tracked or stalked** | Any user | Possible, severe | Users' own location never stored; details of past meetings, and who joined them, deleted 90 days after; approximate location for search; exact place only where needed; blocking hides both people from each other everywhere; parents' requests confirmed through the teen's own account | Low to medium |
| **What someone joins reveals their religion, health or sexual orientation** | Any user | Possible, serious | Attendance visible only to the people in that meeting; never shown outside it; deleted 90 days after the meeting; never used for anything else | Low |
| **Evidence lost** (an abuser deletes their account before a report is reviewed) | Victims | Possible, serious | A report keeps a copy of what was reported, separate from the account | Low |
| **A private meeting found by strangers** | Organisers, attendees | Unlikely, serious | Unguessable ids and row level security, not just hidden in the app; tested | Low |
| **A data breach** | All users | Unlikely, serious | Deny by default; row level security on every table; tests; only the public key in the app; encrypted session; secret scanning; [incident plan](security-and-incidents.md) | Low |
| **Harassment, hate, spam, scams** | Any user | Likely, moderate | Terms accepted before posting; report and block on everything; a person reviews every report; [community guidelines](community-guidelines.md) | Medium, depends on moderation keeping up |
| **A child under 13 signs up** | The child | Possible, serious | Age check at sign-up; accounts closed when found; parents can contact us | Medium. Age can be faked |
| **One person runs everything** (moderation backlog, lost access) | All users | Likely as Metz grows | Plan for help with moderation before growth; two-factor sign-in; recovery plan | Medium |

## Conclusion

With these measures, the risks for adults are acceptable. **The risk to minors stays high**, because age
can't be verified without collecting much more data. Before launch, with the lawyer, decide between:

1. An 18+ minimum (removes most of the risk, and Google Play's Age-Restricted policy may require it for
   an app whose core is meeting strangers), or
2. 13+ with every protection above built, tested, and staffed by enough moderators, and a lawyer's
   opinion on Israel's Capacity Law and the GDPR's rules for children.

Record the decision in [`docs/project/decisions.md`](../project/decisions.md).
