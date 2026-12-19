import { INTERESTS } from '@/features/account/interests';
import { IDEA_DRAFTS } from '@/features/ideas/drafts';
import { IDEAS, ideasFor } from '@/features/ideas/ideas';

describe('the ideas', () => {
  test("three for every interest, in the interests' order, so ids never move", () => {
    expect(Object.keys(IDEA_DRAFTS)).toEqual(INTERESTS.map(({ id }) => id));
    for (const { id } of INTERESTS) {
      expect(IDEAS.filter((idea) => idea.interest === id)).toHaveLength(3);
    }
    expect(IDEAS).toHaveLength(INTERESTS.length * 3);
  });

  test('each has an emoji, a short title and a start a place can follow', () => {
    for (const idea of IDEAS) {
      expect(idea.emoji.length).toBeGreaterThan(0);
      expect(idea.title.trim()).toBe(idea.title);
      expect(idea.title.length).toBeGreaterThan(0);
      // Short enough for the card on a 320-wide phone, and the box always has room to type on.
      expect(idea.title.length).toBeLessThanOrEqual(18);
      expect(idea.start).toMatch(/ (at|in|to|from) $/);
      expect(idea.start.length).toBeLessThanOrEqual(60);
    }
  });

  test('each has believable details', () => {
    for (const idea of IDEAS) {
      const [fewest, most] = idea.people;
      expect(Number.isInteger(fewest) && Number.isInteger(most)).toBe(true);
      expect(fewest).toBeGreaterThanOrEqual(2);
      expect(most).toBeGreaterThanOrEqual(fewest);
      expect(most).toBeLessThanOrEqual(20);
      const [low, high] = idea.cost;
      expect(low).toBeGreaterThanOrEqual(0);
      expect(high).toBeGreaterThanOrEqual(low);
      expect(high).toBeLessThanOrEqual(200);
      expect(idea.minutes % 15).toBe(0);
      expect(idea.minutes).toBeGreaterThanOrEqual(30);
      expect(idea.minutes).toBeLessThanOrEqual(600);
      expect(['morning', 'midday', 'afternoon', 'evening', 'any']).toContain(idea.best);
      for (const words of [idea.bring, idea.place]) {
        expect(words.trim()).toBe(words);
        expect(words.length).toBeGreaterThan(0);
        expect(words.length).toBeLessThanOrEqual(40);
      }
    }
  });

  test('ids are unique', () => {
    expect(new Set(IDEAS.map((idea) => idea.id)).size).toBe(IDEAS.length);
  });
});

describe('ideasFor', () => {
  test('ideas from the chosen interests, as many different ones as there are places', () => {
    for (let seed = 0; seed < 50; seed++) {
      const ideas = ideasFor(['food', 'beach', 'tech', 'music', 'art'], seed);
      expect(ideas).toHaveLength(4);
      const interests = ideas.map((idea) => idea.interest);
      expect(new Set(interests).size).toBe(4);
      for (const interest of interests) {
        expect(['food', 'beach', 'tech', 'music', 'art']).toContain(interest);
      }
    }
  });

  test('one interest: its three ideas first, then one from another interest', () => {
    for (let seed = 0; seed < 50; seed++) {
      const ideas = ideasFor(['coffee'], seed);
      expect(ideas.slice(0, 3).map((idea) => idea.interest)).toEqual([
        'coffee',
        'coffee',
        'coffee',
      ]);
      expect(ideas[3].interest).not.toBe('coffee');
    }
  });

  test('two interests: both before either repeats', () => {
    const ideas = ideasFor(['sport', 'books'], 7);
    expect(new Set(ideas.slice(0, 2).map((idea) => idea.interest))).toEqual(
      new Set(['sport', 'books']),
    );
    expect(ideas.map((idea) => idea.interest).every((i) => i === 'sport' || i === 'books')).toBe(
      true,
    );
  });

  test('none chosen (never asked, or skipped): ideas from four different interests', () => {
    for (const interests of [null, []]) {
      const ideas = ideasFor(interests, 3);
      expect(ideas).toHaveLength(4);
      expect(new Set(ideas.map((idea) => idea.interest)).size).toBe(4);
    }
  });

  test('the same seed gives the same ideas; other seeds give others', () => {
    expect(ideasFor(['food', 'party'], 42)).toEqual(ideasFor(['food', 'party'], 42));
    const seen = new Set<string>();
    for (let seed = 0; seed < 20; seed++) {
      seen.add(
        ideasFor(null, seed)
          .map((idea) => idea.id)
          .join(),
      );
    }
    expect(seen.size).toBeGreaterThan(10);
  });

  test('no idea twice, and any count up to all of them', () => {
    const all = ideasFor(['gaming'], 1, 1000);
    expect(all).toHaveLength(IDEAS.length);
    expect(new Set(all.map((idea) => idea.id)).size).toBe(IDEAS.length);
    expect(ideasFor(['gaming'], 1, 0)).toEqual([]);
  });
});
