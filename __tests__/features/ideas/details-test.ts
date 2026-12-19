import { bestIcon, bestText, costText, durationText, peopleText } from '@/features/ideas/details';
import type { BestTime } from '@/features/ideas/drafts';

describe('the idea card in words', () => {
  test('people', () => {
    expect(peopleText([2, 6])).toBe('2–6 people');
    expect(peopleText([4, 4])).toBe('4 people');
  });

  test('cost: shekels each in Israel', () => {
    expect(costText([40, 70], 'IL')).toBe('₪40–70 each');
    expect(costText([40, 70], 'il')).toBe('₪40–70 each');
    expect(costText([0, 20], 'IL')).toBe('Up to ₪20 each');
    expect(costText([0, 0], 'IL')).toBe('Free');
  });

  test('cost: a level everywhere else, and with no region', () => {
    for (const region of ['US', 'GB', null, undefined]) {
      expect(costText([0, 0], region)).toBe('Free');
      expect(costText([0, 30], region)).toBe('Low cost');
      expect(costText([10, 31], region)).toBe('Medium cost');
      expect(costText([40, 80], region)).toBe('Medium cost');
      expect(costText([60, 81], region)).toBe('Higher cost');
      expect(costText([40, 70], region)).not.toContain('₪');
    }
  });

  test('how long', () => {
    expect(durationText(45)).toBe('About 45 minutes');
    expect(durationText(60)).toBe('About 1 hour');
    expect(durationText(90)).toBe('About 1½ hours');
    expect(durationText(120)).toBe('About 2 hours');
    expect(durationText(150)).toBe('About 2½ hours');
    expect(durationText(405)).toBe('About 6½ hours');
    expect(durationText(420)).toBe('Most of the day');
    expect(durationText(480)).toBe('Most of the day');
  });

  test('the best time', () => {
    expect(bestText('evening')).toBe('Best in the evening');
    expect(bestText('midday')).toBe('Best at midday');
    expect(bestText('any')).toBe('Any time of day');
  });

  test('each time of day has its own picture', () => {
    const times: BestTime[] = ['morning', 'midday', 'afternoon', 'evening', 'any'];
    const icons = times.map(bestIcon);
    expect(icons).toEqual(['sunrise', 'sun', 'cloud-sun', 'moon', 'clock']);
    expect(new Set(icons).size).toBe(times.length);
  });
});
