// The steps under New meeting's sentence: what the phone reads in a sentence, and the words a chip
// adds or takes out again.
import {
  choicesFor,
  customChoice,
  firstMissing,
  hasChoice,
  isDone,
  partsOf,
  saidFor,
  startStep,
  STEPS,
  tipFor,
  toggleChoice,
  type Choice,
} from '@/features/meetings/sentence-steps';

const THURSDAY = '2027-01-07';
const when = choicesFor('when', THURSDAY);
const days = when.days ?? [];
const times = when.choices;
const what = choicesFor('what', THURSDAY).choices;
const where = choicesFor('where', THURSDAY).choices;
const bring = choicesFor('bring', THURSDAY).choices;
const chip = (list: Choice[], label: string) => {
  const found = list.find((choice) => choice.label === label);
  if (!found) throw new Error(`no chip ${label}`);
  return found;
};

describe('partsOf', () => {
  it('reads every part of the owner’s example', () => {
    expect(
      partsOf('Dinner with friends at Sokolov 80, Holon, tomorrow at 19:30. Bring 50 shekels.'),
    ).toEqual({ what: true, day: true, time: true, where: true, bring: true });
  });

  it('finds nothing in an empty sentence', () => {
    expect(partsOf('  ')).toEqual({
      what: false,
      day: false,
      time: false,
      where: false,
      bring: false,
    });
  });

  it('does not take a time, a while or a day for a place', () => {
    for (const sentence of [
      'Pizza tomorrow at 19:00',
      'Run in the evening',
      'Coffee in an hour',
      'Coffee in 2 hours',
      'Lunch at 1pm',
      'Dinner at least 4 of us',
      'Dinner for 6',
      'Dinner with 5 friends',
      'Dinner Friday 25/12',
      'Bring 50 shekels',
    ]) {
      expect([sentence, partsOf(sentence).where]).toEqual([sentence, false]);
    }
  });

  it('finds a place after "at" or "in", a street with its number, or a kind of place', () => {
    for (const sentence of [
      'Dinner at Dana’s',
      'Football in the park',
      'Meet at Sokolov 80',
      'Dinner Sokolov 80 Holon',
      'Coffee café',
    ]) {
      expect([sentence, partsOf(sentence).where]).toEqual([sentence, true]);
    }
  });

  it('says a sentence of only a day and a time has no plan yet', () => {
    expect(partsOf('tomorrow at 19:00').what).toBe(false);
    expect(partsOf('Friday at 8pm at my place').what).toBe(false);
    expect(partsOf('Movie night').what).toBe(true);
    expect(partsOf('Arcade tonight').what).toBe(true);
    expect(partsOf('Theatre tomorrow').what).toBe(true);
  });

  it('tells a day from a time', () => {
    expect(partsOf('Dinner tomorrow')).toMatchObject({ day: true, time: false });
    expect(partsOf('Dinner at 19:30')).toMatchObject({ day: false, time: true });
    expect(partsOf('Dinner at 7, Friday')).toMatchObject({ day: true, time: true });
    expect(partsOf('Dinner on 25.12 at 8pm')).toMatchObject({ day: true, time: true });
    expect(partsOf('Picnic in the sun').day).toBe(false);
  });

  it('reads Hebrew', () => {
    expect(partsOf('ארוחת ערב מחר בשעה 19:30 אצל דנה, להביא 50 שקל')).toEqual({
      what: true,
      day: true,
      time: true,
      where: true,
      bring: true,
    });
    expect(partsOf('פיצה ביום שישי')).toMatchObject({ day: true, where: false });
    expect(partsOf('שניצל בערב')).toMatchObject({ day: false, time: true });
    expect(partsOf('מחר בשעה 19:00').what).toBe(false);
    expect(partsOf('יום הולדת עם חברים טובים').where).toBe(false);
  });

  it('finds what to bring', () => {
    expect(partsOf('Dinner, bring snacks').bring).toBe(true);
    expect(partsOf('Dinner, 40₪ each').bring).toBe(true);
    expect(partsOf('Dinner at 19:00').bring).toBe(false);
  });
});

describe('the steps', () => {
  it('are What, When, Where and an optional Bring', () => {
    expect(STEPS.map((step) => [step.id, step.optional ?? false])).toEqual([
      ['what', false],
      ['when', false],
      ['where', false],
      ['bring', true],
    ]);
  });

  it('count When as done only with a day and a time', () => {
    expect(isDone(partsOf('Dinner tomorrow'), 'when')).toBe(false);
    expect(isDone(partsOf('Dinner tomorrow at 19:00'), 'when')).toBe(true);
  });

  it('start at the first part the sentence is missing', () => {
    expect(firstMissing(partsOf(''))).toBe('what');
    expect(firstMissing(partsOf('Dinner'))).toBe('when');
    expect(firstMissing(partsOf('Dinner tomorrow'))).toBe('when');
    expect(firstMissing(partsOf('Dinner tomorrow at 19:00'))).toBe('where');
    expect(firstMissing(partsOf('Dinner tomorrow at 19:00 at my place'))).toBe('bring');
    expect(firstMissing(partsOf('Pizza night at '))).toBe('when');
  });

  it('ask for the missing half of When', () => {
    expect(tipFor('when', partsOf('Dinner tomorrow'))).toMatch(/time/);
    expect(tipFor('when', partsOf('Dinner at 19:00'))).toMatch(/day/);
    expect(tipFor('when', partsOf('Dinner'))).toBe(STEPS[1].tip);
    expect(tipFor('where', partsOf('Dinner'))).toBe(STEPS[2].tip);
  });

  it('offer the coming days and some times', () => {
    expect(days.map((day) => day.text)).toEqual(['today', 'tomorrow', 'on Saturday']);
    expect(times.map((time) => time.text)).toContain('at 19:00');
    expect(choicesFor('what', THURSDAY).days).toBeUndefined();
  });
});

describe('the chips', () => {
  it('build a sentence step by step', () => {
    let sentence = toggleChoice('', 'what', chip(what, 'Dinner'), what);
    expect(sentence).toBe('Dinner');
    sentence = toggleChoice(sentence, 'when', chip(days, 'Tomorrow'), days);
    expect(sentence).toBe('Dinner tomorrow');
    sentence = toggleChoice(sentence, 'when', chip(times, '19:00'), times);
    expect(sentence).toBe('Dinner tomorrow at 19:00');
    sentence = toggleChoice(sentence, 'where', chip(where, 'My place'), where);
    expect(sentence).toBe('Dinner tomorrow at 19:00 at my place');
    sentence = toggleChoice(sentence, 'bring', chip(bring, 'Snacks'));
    expect(sentence).toBe('Dinner tomorrow at 19:00 at my place, bring snacks');
    expect(firstMissing(partsOf(sentence))).toBe('bring');
    expect(STEPS.every((step) => isDone(partsOf(sentence), step.id))).toBe(true);
  });

  it('take their words out again on a second tap', () => {
    const sentence = 'Dinner tomorrow at 19:00 at my place, bring snacks';
    expect(toggleChoice(sentence, 'bring', chip(bring, 'Snacks'))).toBe(
      'Dinner tomorrow at 19:00 at my place',
    );
    expect(toggleChoice(sentence, 'when', chip(days, 'Tomorrow'), days)).toBe(
      'Dinner at 19:00 at my place, bring snacks',
    );
    expect(toggleChoice('Dinner', 'what', chip(what, 'Dinner'), what)).toBe('');
  });

  it('swap one day, time, place or plan for another', () => {
    expect(toggleChoice('Dinner tomorrow at 19:00', 'when', chip(times, '20:00'), times)).toBe(
      'Dinner tomorrow at 20:00',
    );
    expect(toggleChoice('Dinner today at 19:00', 'when', chip(days, 'Tomorrow'), days)).toBe(
      'Dinner at 19:00 tomorrow',
    );
    expect(toggleChoice('Dinner at my place', 'where', chip(where, 'A café'), where)).toBe(
      'Dinner at a café',
    );
    expect(toggleChoice('Dinner tomorrow', 'what', chip(what, 'Coffee'), what)).toBe(
      'Coffee tomorrow',
    );
  });

  it('show as chosen when the sentence has their words, in any case', () => {
    expect(hasChoice('Dinner TOMORROW at 19:00', chip(days, 'Tomorrow'))).toBe(true);
    expect(hasChoice('Dinner Saturday', chip(days, 'Saturday'))).toBe(true);
    expect(hasChoice('Dinners', chip(what, 'Dinner'))).toBe(false);
    expect(hasChoice('Dinner at 19:005', chip(times, '19:00'))).toBe(false);
  });

  it('put the plan first and a day in lower case after it', () => {
    expect(toggleChoice('Tomorrow at 19:00', 'what', chip(what, 'Dinner'), what)).toBe(
      'Dinner tomorrow at 19:00',
    );
    expect(toggleChoice('Dana’s birthday', 'what', chip(what, 'Dinner'), what)).toBe(
      'Dinner Dana’s birthday',
    );
  });

  it('finish an idea that ends in "at" with the place alone', () => {
    const sentence = toggleChoice('Pizza night at ', 'where', chip(where, 'My place'), where);
    expect(sentence).toBe('Pizza night at my place');
    expect(hasChoice(sentence, chip(where, 'My place'))).toBe(true);
    expect(toggleChoice(sentence, 'where', chip(where, 'My place'), where)).toBe('Pizza night');
  });

  it('keep an idea’s "at" for its place', () => {
    expect(startStep('Pizza night at ')).toBe('where');
    expect(startStep('Dinner')).toBe('when');
    let sentence = toggleChoice('Pizza night at ', 'when', chip(days, 'Tomorrow'), days);
    expect(sentence).toBe('Pizza night tomorrow at');
    sentence = toggleChoice(sentence, 'when', chip(times, '19:00'), times);
    expect(sentence).toBe('Pizza night tomorrow at 19:00 at');
    expect(toggleChoice(sentence, 'where', chip(where, 'A park'), where)).toBe(
      'Pizza night tomorrow at 19:00 at a park',
    );
    expect(toggleChoice('Pizza night at', 'bring', chip(bring, 'Snacks'))).toBe(
      'Pizza night, bring snacks',
    );
  });

  it('start a new sentence after a full stop', () => {
    expect(toggleChoice('Dinner at 19:00.', 'bring', chip(bring, 'Snacks'))).toBe(
      'Dinner at 19:00. Bring snacks',
    );
    expect(toggleChoice('', 'when', chip(days, 'Today'), days)).toBe('Today');
  });
});

describe('what each step’s row shows', () => {
  const example = 'Dinner with friends at Sokolov 80, Holon, tomorrow at 19:30. Bring 50 shekels.';

  it('says each part of the owner’s example in a few words', () => {
    expect(saidFor('what', example)).toBe('Dinner with friends');
    expect(saidFor('when', example)).toBe('Tomorrow, 19:30');
    expect(saidFor('where', example)).toBe('Sokolov 80');
    expect(saidFor('bring', example)).toBe('Bring 50 shekels');
  });

  it('says nothing for a part the sentence doesn’t have', () => {
    expect(saidFor('what', '')).toBe('');
    expect(saidFor('what', 'tomorrow at 19:00')).toBe('');
    expect(saidFor('when', 'Football in the park')).toBe('');
    expect(saidFor('where', 'Dinner at 19:00')).toBe('');
    expect(saidFor('bring', 'Dinner')).toBe('');
  });

  it('reads other wording and Hebrew', () => {
    expect(saidFor('what', 'Football in the park')).toBe('Football');
    expect(saidFor('where', 'Football in the park tomorrow')).toBe('The park');
    expect(saidFor('when', 'Dinner tomorrow at 8pm')).toBe('Tomorrow, 8pm');
    const hebrew = 'ארוחת ערב מחר בשעה 19:30 אצל דנה';
    expect(saidFor('what', hebrew)).toBe('ארוחת ערב');
    expect(saidFor('when', hebrew)).toBe('מחר, 19:30');
    expect(saidFor('where', hebrew)).toBe('אצל דנה');
  });
});

describe('a chip of your own (Custom)', () => {
  it('joins what was typed the way the step’s chips are', () => {
    expect(customChoice('where', 'Dana’s place')).toEqual({
      label: 'Dana’s place',
      text: 'at Dana’s place',
    });
    expect(customChoice('where', 'in the garden')?.text).toBe('in the garden');
    expect(customChoice('bring', 'a ball')).toEqual({ label: 'A ball', text: 'bring a ball' });
    expect(customChoice('bring', 'no kids')?.text).toBe('no kids');
    expect(customChoice('bring', 'nothing fancy')?.text).toBe('bring nothing fancy');
    expect(customChoice('when', 'Sunday 18:30')?.text).toBe('on Sunday 18:30');
    expect(customChoice('when', 'next week')?.text).toBe('next week');
    expect(customChoice('what', '  Bowling   night ')).toEqual({
      label: 'Bowling night',
      text: 'Bowling night',
    });
    expect(customChoice('where', 'אצל דנה')?.text).toBe('אצל דנה');
    expect(customChoice('bring', '   ')).toBeNull();
  });

  it('swaps for the step’s chip like another chip', () => {
    const own = customChoice('where', 'Dana’s place');
    if (!own) throw new Error('no chip');
    const sentence = toggleChoice('Dinner tomorrow at my place', 'where', own, where);
    expect(sentence).toBe('Dinner tomorrow at Dana’s place');
    expect(hasChoice(sentence, own)).toBe(true);
    expect(hasChoice(sentence, chip(where, 'My place'))).toBe(false);
  });
});
