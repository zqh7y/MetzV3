// The steps under New meeting's sentence (the owner's ask of 19 December: "suggestions and tips what
// to write ... what is missing ... step to step", his picks "Step by step", "The phone", "On tap"):
// What, When, Where and Bring, each a question with chips that add words to the sentence and a tip.
// The phone reads the sentence for each part with simple rules, in English and Hebrew, so a step the
// sentence already covers shows as done. Nothing is sent anywhere: Metz AI reads the sentence only
// when the organiser taps "Fill it in". The rules can miss unusual wording; they only guide, the AI
// and the organiser's check decide. Tested in __tests__/features/meetings/sentence-steps-test.ts.
import { quickDays } from './when';

export type StepId = 'what' | 'when' | 'where' | 'bring';

/** The line icon beside each step and beside "Custom" (assets/images/icons/), for anyone who reads
 * English slowly, as on Ideas for you. */
export const STEP_ICONS = {
  what: 'party-popper',
  when: 'calendar-clock',
  where: 'map-pin',
  bring: 'backpack',
  custom: 'pencil',
} as const;

export type Step = { id: StepId; name: string; question: string; tip: string; optional?: true };

export const STEPS: readonly Step[] = [
  {
    id: 'what',
    name: 'What',
    question: 'What’s the plan?',
    tip: 'A few words are enough: “Pizza night”, “Football in the park”.',
  },
  {
    id: 'when',
    name: 'When',
    question: 'When is it?',
    tip: 'A day and a time, so guests can plan.',
  },
  {
    id: 'where',
    name: 'Where',
    question: 'Where is it?',
    tip: 'A place’s name or an address, like “at Sokolov 80, Holon”.',
  },
  {
    id: 'bring',
    name: 'Bring',
    question: 'Anything to bring or know?',
    tip: 'Optional: leave it empty if there’s nothing to bring.',
    optional: true,
  },
];

/** What the sentence says, part by part; When has a day and a time of its own. */
export type Parts = { what: boolean; day: boolean; time: boolean; where: boolean; bring: boolean };

// The rules, in English and Hebrew. Hebrew has no \b, so a Hebrew word is one with no Hebrew letter
// just before or after it (an "and", ו, may come first).
const rule = (...parts: string[]) => new RegExp(parts.join('|'), 'iu');
const he = (words: string) => String.raw`(?<![\u0590-\u05FF])ו?(?:${words})(?![\u0590-\u05FF])`;
const WEEKDAY = String.raw`(?:mon|tues|wednes|thurs|fri|satur|sun)day|mon|tue|tues|wed|thu|thur|thurs|fri|sat`;
const MONTH = String.raw`jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?`;
const HE_WEEKDAY = 'ראשון|שני|שלישי|רביעי|חמישי|שישי';

const TIME = rule(
  String.raw`(?:^|[^\d])(?:[01]?\d|2[0-3])[:.][0-5]\d(?!\d)`, // 19:30, 9.15
  String.raw`\b(?:1[0-2]|0?[1-9])\s?(?:am|pm)\b`, // 7pm
  // "at 7" at the end, before a comma or before a day
  String.raw`\bat\s+(?:1[0-2]|[1-9])(?=\s*(?:$|[,.!?]|(?:on|today|tonight|tomorrow|this|next)\b))`,
  String.raw`\b(?:noon|midnight|tonight|morning|afternoon|evening|o'?clock)\b`,
  he('בשעה|בבוקר|בצהריים|אחר הצהריים|אחה"צ|בערב|הערב|בלילה'),
);
// A time written in numbers, "19:30" or "7pm", before a word like "evening" when saying which.
const TIME_NUMBER = rule(
  String.raw`(?:^|[^\d])(?:[01]?\d|2[0-3])[:.][0-5]\d(?!\d)`,
  String.raw`\b(?:1[0-2]|0?[1-9])\s?(?:am|pm)\b`,
);
const DAY = rule(
  String.raw`\b(?:today|tonight|tomorrow|weekend|next week|this (?:morning|afternoon|evening)|${WEEKDAY})\b`,
  String.raw`\b(?:0?[1-9]|[12]\d|3[01])[/.](?:0?[1-9]|1[0-2])(?:[/.]\d{2,4})?\b`, // 25/12, 25.12.2027
  String.raw`\b\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?(?:${MONTH})\b`, // 25 December
  String.raw`\b(?:${MONTH})\s+\d{1,2}(?:st|nd|rd|th)?\b`, // December 25
  he(String.raw`היום|הערב|מחרתיים|מחר|(?:ב?יום\s+|ב)(?:${HE_WEEKDAY})|ב?שבת|ב?סופ"ש|ב?סוף השבוע`),
);
const WHERE = rule(
  // "at", "in" or "near" before something that isn't a time or a while: not "at 19:30", "in 2
  // hours", "in the evening", "at least", "in an hour", "on Friday"
  String.raw`\b(?:at|in|near)\s+(?!(?:about\s+|around\s+)?\d{1,2}(?:[:.]\d{2})?\s*(?:am|pm|o'?clock|hours?|minutes?|mins?)?(?:\s|$|[,.!?]))(?!(?:the\s+|an?\s+)?(?:morning|afternoon|evening|night|noon|midnight|weekend|week|hour|minute|bit|while|moment|month|year|time|least|all|once|total|advance|person|case|mind|touch|charge|${MONTH}|${WEEKDAY})s?\b)[\p{L}\d]`,
  // a street and its number, "Sokolov 80", but not "Bring 50", "for 6", "Friday 25/12", "5 friends"
  String.raw`(?<![\p{L}\d])(?!(?:for|bring|with|about|least|most|only|max|around|than|plus|pay|costs?|each|until|till|from|under|over|aged?|maybe|just|today|tomorrow|tonight|weekend|${WEEKDAY}|${MONTH}|בשעה|להביא|עם|עד|רק|בערך|לפחות|מקסימום|לכל)(?![\p{L}]))\p{L}{3,}\s+\d{1,4}(?![\d:.])(?!\s*(?:₪|%|\$|€|shekels?|nis|dollars?|euros?|bucks|people|persons?|friends|guests|kids|players|minutes?|mins?|hours?|hrs?|days?|weeks?|months?|years?|am|pm|o'?clock|שקלים|שקל|ש"ח|אנשים|חברים|דקות|שעות|ימים)(?![\p{L}]))`,
  String.raw`(?<![\p{L}])(?:my place|home|park|beach|caf[eé]|restaurant|bar|pub|mall|cinema|gym|office|school|library|stadium|pool)(?![\p{L}])`,
  he(
    'אצל[\u0590-\u05FF]*|ברחוב|רחוב|בבית|בפארק|בגן|בים|בחוף|בקניון|במסעדה|בקפה|בקולנוע|בכיכר|במשרד|בספרייה',
  ),
);
const BRING = rule(
  String.raw`\b(?:bring|wear|pay|money|cash|shekels?|nis|dollars?|euros?|bucks|no plus[- ]ones?)\b`,
  String.raw`₪|\$|€`,
  he('להביא|תביאו|תביאי|תביא|שקלים|שקל|ש"ח|כסף|ללבוש'),
);

// Words that say nothing about what the plan is: the joins, and the other steps' own words.
const NOT_WHAT = new RegExp(
  [
    String.raw`\b(?:at|in|on|near|the|an?|and|with|this|next|bring|don|t|other|friends|money|cash|food|snacks|shekels?|today|tonight|tomorrow|weekend|morning|afternoon|evening|night|noon|midnight|am|pm|o'?clock|${WEEKDAY}|my|place|home|park|caf[eé]|restaurant)(?![\p{L}])`,
    String.raw`\d+`,
    he(
      `היום|הערב|מחרתיים|מחר|בשעה|להביא|אצל[\u0590-\u05FF]*|ברחוב|רחוב|ב?יום|עם|של|את|בערב|בבוקר|בלילה|בצהריים|ב?שבת|ב?(?:${HE_WEEKDAY})|שקלים|שקל|כסף`,
    ),
  ].join('|'),
  'giu',
);

/** Which parts the sentence already has, by the phone's simple rules. */
export function partsOf(sentence: string): Parts {
  const text = sentence.trim();
  return {
    // Something left once When's words and the joins are taken out: "tomorrow at 19:00" has no What.
    what: /\p{L}{3,}/u.test(text.replace(NOT_WHAT, ' ')),
    day: DAY.test(text),
    time: TIME.test(text),
    where: WHERE.test(text),
    bring: BRING.test(text),
  };
}

/** Whether a step is done: When needs both a day and a time. */
export function isDone(parts: Parts, step: StepId): boolean {
  return step === 'when' ? parts.day && parts.time : parts[step];
}

/** The first step the sentence doesn't cover yet, or the last one (Bring, which is optional). */
export function firstMissing(parts: Parts): StepId {
  return STEPS.find((step) => !isDone(parts, step.id))?.id ?? 'bring';
}

// A sentence that ends in "at" or "in" (an idea's start, "Pizza night at ") waits for a place.
const DANGLING = /^(.*\S)\s+(at|in)$/i;

/** The step to start on: Where, for a sentence that waits for a place; else the first one missing. */
export function startStep(sentence: string): StepId {
  return DANGLING.test(sentence.trim()) ? 'where' : firstMissing(partsOf(sentence));
}

/** The tip under a step, sharper when When has only one of its two halves. */
export function tipFor(step: StepId, parts: Parts): string {
  if (step === 'when' && parts.day && !parts.time)
    return 'Add a time, so guests know when to come.';
  if (step === 'when' && parts.time && !parts.day) return 'Add a day: today, tomorrow or a date.';
  return STEPS.find((s) => s.id === step)?.tip ?? '';
}

/** A chip: its words on the chip, and the words it adds to the sentence. */
export type Choice = { label: string; text: string };

const WHAT: readonly Choice[] = [
  { label: 'Dinner', text: 'Dinner' },
  { label: 'Coffee', text: 'Coffee' },
  { label: 'Movie night', text: 'Movie night' },
  { label: 'Football', text: 'Football' },
  { label: 'Birthday', text: 'Birthday' },
  { label: 'Study session', text: 'Study session' },
];
const TIMES = ['10:00', '13:00', '18:00', '19:00', '20:00', '21:00'];
const WHERE_CHOICES: readonly Choice[] = [
  { label: 'My place', text: 'at my place' },
  { label: 'A café', text: 'at a café' },
  { label: 'A park', text: 'in a park' },
  { label: 'A restaurant', text: 'at a restaurant' },
];
const BRING_CHOICES: readonly Choice[] = [
  { label: 'Snacks', text: 'bring snacks' },
  { label: 'Money for food', text: 'bring money for food' },
  { label: 'No plus-ones', text: 'don’t bring other friends' },
];

/** The chips of a step; When's days follow the calendar (today, tomorrow, the weekend). */
export function choicesFor(step: StepId, today: string): { days?: Choice[]; choices: Choice[] } {
  if (step === 'what') return { choices: [...WHAT] };
  if (step === 'where') return { choices: [...WHERE_CHOICES] };
  if (step === 'bring') return { choices: [...BRING_CHOICES] };
  const days = quickDays(today).map(({ label }) => ({
    label,
    text: label === 'Today' || label === 'Tomorrow' ? label.toLowerCase() : `on ${label}`,
  }));
  return { days, choices: TIMES.map((time) => ({ label: time, text: `at ${time}` })) };
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// The chip's words as a whole, in any case, with the comma or space joining them before; or only at
// the start, where a plan's chip puts them.
const found = (text: string, atStart = false) =>
  new RegExp(`${atStart ? '^\\s*' : '(?:,\\s*|\\s+|^)'}${escape(text)}(?![\\p{L}\\d])`, 'iu');

/** Whether the sentence has a chip's words (the chip shows as chosen). */
export function hasChoice(sentence: string, choice: Choice): boolean {
  return found(choice.text).test(sentence) || found(placeOnly(choice.text)).test(sentence);
}

// "at a café" without its "at" (for a sentence that already ends in "at", an idea's start), "on
// Friday" without its "on".
const placeOnly = (text: string) => text.replace(/^(?:at|in|on)\s+/, '');

/** The sentence without a chip's words, or null when it doesn't have them. */
function without(sentence: string, choice: Choice, atStart = false): string | null {
  for (const words of [choice.text, placeOnly(choice.text)]) {
    const there = found(words, atStart);
    if (there.test(sentence)) return tidyJoins(sentence.replace(there, ''));
  }
  return null;
}

/**
 * The sentence with a chip's words added, or taken out again when they are there already. A chip of
 * a set where one is chosen (a day, a time, a place, a plan) first takes out the set's other chip; a
 * plan's only from the start, so "Dana's birthday" keeps its "birthday". What's words go first; the
 * rest go at the end, Bring's after a comma. A sentence ending in "at" or "in" (an idea's start,
 * "Pizza night at ") takes a place's words without their own "at", and a day or a time before it.
 */
export function toggleChoice(
  sentence: string,
  step: StepId,
  choice: Choice,
  oneOf: readonly Choice[] = [],
): string {
  const off = without(sentence, choice);
  if (off !== null) return off;
  for (const other of oneOf) sentence = without(sentence, other, step === 'what') ?? sentence;
  const text = sentence.trim();
  if (text === '') return capital(choice.text);
  if (step === 'what') return `${choice.text} ${lowerFirst(text)}`;
  if (step === 'where' && /\b(?:at|in)$/i.test(text)) return `${text} ${placeOnly(choice.text)}`;
  // A sentence waiting for a place keeps its "at" last: "Pizza night tomorrow at"; what to bring
  // drops it ("Pizza night, bring snacks").
  const waiting = DANGLING.exec(text);
  if (waiting) {
    const [, before, word] = waiting;
    return step === 'bring' ? `${before}, ${choice.text}` : `${before} ${choice.text} ${word}`;
  }
  const end = /[.!?]$/.test(text) ? `${text} ${capital(choice.text)}` : null;
  if (end) return end;
  return step === 'bring' ? `${text}, ${choice.text}` : `${text} ${choice.text}`;
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
// "Tomorrow at 19:00" after "Dinner" reads "Dinner tomorrow at 19:00"; any other word, a name
// perhaps, keeps its capital.
const lowerFirst = (text: string) =>
  /^(?:Today|Tonight|Tomorrow|On|At|In|This|Next|Bring)\b/.test(text)
    ? text.charAt(0).toLowerCase() + text.slice(1)
    : text;
const tidyJoins = (text: string) =>
  capital(
    text
      .replace(/\s+,/g, ',')
      .replace(/,\s*,/g, ',')
      .replace(/^[\s,]+|[\s,]+$/g, '')
      .replace(/\s{2,}/g, ' '),
  );

// The ends of a piece of the sentence: spaces and punctuation.
const trimmed = (text: string) => text.replace(/^[\s,.;:!?-]+|[\s,.;:!?-]+$/g, '');
const firstAt = (rule: RegExp, text: string) => rule.exec(text)?.index ?? Infinity;

/**
 * What the sentence says for a step, in a few words, for the step's row ("Tomorrow, 19:30", "Sokolov
 * 80"), or '' when it says nothing. Read by the same simple rules, so a guide, not an answer.
 */
export function saidFor(step: StepId, sentence: string): string {
  const text = sentence.trim();
  if (step === 'what') {
    // The words before the first day, time, place, thing to bring or punctuation.
    const end = Math.min(
      text.length,
      ...[DAY, TIME, WHERE, BRING, /[,.!?]/].map((rule) => firstAt(rule, text)),
    );
    const words = trimmed(text.slice(0, end));
    return partsOf(text).what ? capital(words) : '';
  }
  if (step === 'when') {
    const day = DAY.exec(text)?.[0];
    const time = (TIME_NUMBER.exec(text) ?? TIME.exec(text))?.[0];
    return [day, time]
      .filter((part): part is string => part !== undefined)
      .map((part) => capital(trimmed(part)))
      .join(', ');
  }
  const found = (step === 'where' ? WHERE : BRING).exec(text);
  if (!found) return '';
  // From there to the next punctuation, day or time.
  const rest = text.slice(found.index);
  const end = Math.min(
    rest.length,
    ...[/[,.!?]/, DAY, TIME].map((rule) => firstAt(rule, rest.slice(1)) + 1),
  );
  return capital(trimmed(rest.slice(0, end)).replace(/^(?:at|in|near)\s+/i, ''));
}

/**
 * A chip of the organiser's own ("Custom"): the words they typed, joined the way the step's chips
 * are ("at" before a place, "bring" before a thing, "on" before a weekday), or as typed when they
 * already start that way or are in Hebrew. Null for nothing typed.
 */
export function customChoice(step: StepId, typed: string): Choice | null {
  const label = typed.replace(/\s+/g, ' ').trim();
  if (label === '') return null;
  const plain = /[\u0590-\u05FF]/.test(label) || step === 'what';
  const starts = (words: string) => new RegExp(`^(?:${words})(?![\\p{L}])`, 'iu').test(label);
  const text = plain
    ? label
    : step === 'where'
      ? starts('at|in|near|on')
        ? label
        : `at ${label}`
      : step === 'bring'
        ? starts("bring|don’t|don't|no|wear|pay")
          ? label
          : `bring ${label}`
        : starts(String.raw`(?:mon|tues|wednes|thurs|fri|satur|sun)day`)
          ? `on ${label}`
          : label;
  // Its tile starts with a capital, like the other tiles' names.
  return { label: capital(label), text };
}
