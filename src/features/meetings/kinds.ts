// The 8 kinds of meeting, as the app shows them: an emoji and a name (the owner's pick of 18
// December; six emoji changed the same day to match the 3D objects he picked from a side-by-side sheet). The AI picks one, the organiser can change it, and the database checks it is one of
// these (meetings_kind). From the look's step 3, each gets its own pin on the map.
import type { ImageSourcePropType } from 'react-native';

import type { Kind } from '../../../supabase/functions/_shared/meeting-form.ts';

export const KIND_LOOK: Record<Kind, { emoji: string; name: string }> = {
  food: { emoji: '🍕', name: 'Food & drinks' },
  sport: { emoji: '🏀', name: 'Sport' },
  study: { emoji: '🎓', name: 'Study' },
  party: { emoji: '🎉', name: 'Party' },
  games: { emoji: '🕹️', name: 'Games' },
  outdoors: { emoji: '🏕️', name: 'Outdoors' },
  movies: { emoji: '🍿', name: 'Movies & shows' },
  other: { emoji: '✨', name: 'Other' },
};

/** "🍕 Food & drinks". */
export function kindLabel(kind: Kind): string {
  // "Other" for anything unknown, such as a meeting read by an older or newer version of the app.
  const look = KIND_LOOK[kind] ?? KIND_LOOK.other;
  return `${look.emoji} ${look.name}`;
}

/**
 * Each kind's 3D object, on the left of its chip on Check your meeting (the owner's ask of 18
 * December): Microsoft's Fluent Emoji in their 3D style (MIT licence,
 * assets/images/LICENSE-fluent-emoji.txt), shrunk to 120 pixels square (40 shown, sharp at 3 times).
 */
export const KIND_PICTURE: Record<Kind, ImageSourcePropType> = {
  food: require('../../../assets/images/kinds/food.png'),
  sport: require('../../../assets/images/kinds/sport.png'),
  study: require('../../../assets/images/kinds/study.png'),
  party: require('../../../assets/images/kinds/party.png'),
  games: require('../../../assets/images/kinds/games.png'),
  outdoors: require('../../../assets/images/kinds/outdoors.png'),
  movies: require('../../../assets/images/kinds/movies.png'),
  other: require('../../../assets/images/kinds/other.png'),
};
