// The idea card's details in words: how many people, about what it costs each, how long it takes and
// the best time of day. Cost in shekels for a phone set to Israel, and as a level elsewhere (the owner's
// choice of 19 December): the ideas' prices are Israeli ones, and a shekel price means little abroad.
import type { BestTime } from './drafts';

export function peopleText([min, max]: readonly [number, number]): string {
  return min === max ? `${min} people` : `${min}–${max} people`;
}

/** Shekels each in Israel; elsewhere Free, Low, Medium or Higher cost, from the top of the range. */
export function costText(
  [min, max]: readonly [number, number],
  regionCode: string | null | undefined,
) {
  if (max === 0) return 'Free';
  if (regionCode?.toUpperCase() === 'IL') {
    return min === 0 ? `Up to ₪${max} each` : `₪${min}–${max} each`;
  }
  if (max <= 30) return 'Low cost';
  if (max <= 80) return 'Medium cost';
  return 'Higher cost';
}

/** About how long: minutes under an hour, then hours and halves; a whole day from 7 hours. */
export function durationText(minutes: number): string {
  if (minutes < 60) return `About ${minutes} minutes`;
  if (minutes >= 420) return 'Most of the day';
  const hours = Math.floor(minutes / 60);
  const half = minutes % 60 >= 30 ? '½' : '';
  return hours === 1 && !half ? 'About 1 hour' : `About ${hours}${half} hours`;
}

const BEST: Record<BestTime, string> = {
  morning: 'Best in the morning',
  midday: 'Best at midday',
  afternoon: 'Best in the afternoon',
  evening: 'Best in the evening',
  any: 'Any time of day',
};

export const bestText = (best: BestTime) => BEST[best];

/** The line icons beside the details (assets/images/icons/, Lucide's, in the labels' grey). */
export const DETAIL_ICONS = [
  'users',
  'wallet',
  'timer',
  'sunrise',
  'sun',
  'cloud-sun',
  'moon',
  'clock',
  'backpack',
  'map-pin',
] as const;
export type DetailIcon = (typeof DETAIL_ICONS)[number];

// A picture of the time of day beside its words, for someone who doesn't read the language well (the
// owner's ask of 19 December): the sun rising, the sun high, the sun behind a cloud, the moon, a clock.
const BEST_ICON: Record<BestTime, DetailIcon> = {
  morning: 'sunrise',
  midday: 'sun',
  afternoon: 'cloud-sun',
  evening: 'moon',
  any: 'clock',
};

export const bestIcon = (best: BestTime) => BEST_ICON[best];
