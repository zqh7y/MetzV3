// What an organiser likes to do, chosen from a fixed list right after signing up (asked once after
// logging in for older accounts, and changeable from the account screen): the owner's decision of 18
// December. The main screen suggests what to do from them. Kept in the account (accounts.interests);
// only its owner can read it. A fixed list, never typed, so nothing sensitive (religion, health,
// politics) can be written in. The database checks every value against the same list:
// supabase/migrations/20261218235000_account_interests.sql, and a test checks the two match.

export const INTERESTS = [
  { id: 'food', label: 'Food', emoji: '🍕' },
  { id: 'coffee', label: 'Coffee', emoji: '☕' },
  { id: 'cooking', label: 'Cooking', emoji: '🍳' },
  { id: 'party', label: 'Parties', emoji: '🎉' },
  { id: 'music', label: 'Music', emoji: '🎵' },
  { id: 'movies', label: 'Movies & series', emoji: '🎬' },
  { id: 'gaming', label: 'Video games', emoji: '🎮' },
  { id: 'board-games', label: 'Board games', emoji: '🎲' },
  { id: 'sport', label: 'Sport', emoji: '⚽' },
  { id: 'outdoors', label: 'Hiking & parks', emoji: '🥾' },
  { id: 'beach', label: 'Beach', emoji: '🏖️' },
  { id: 'trips', label: 'Day trips', emoji: '🚗' },
  { id: 'study', label: 'Study', emoji: '📚' },
  { id: 'books', label: 'Books', emoji: '📖' },
  { id: 'art', label: 'Art & crafts', emoji: '🎨' },
  { id: 'photography', label: 'Photography', emoji: '📷' },
  { id: 'tech', label: 'Tech', emoji: '💻' },
  { id: 'hangouts', label: 'Hanging out', emoji: '🛋️' },
] as const;

export type InterestId = (typeof INTERESTS)[number]['id'];

const KNOWN = new Set<string>(INTERESTS.map((interest) => interest.id));

export function isInterest(value: unknown): value is InterestId {
  return typeof value === 'string' && KNOWN.has(value);
}

/**
 * The interests as the database keeps them: known ones only, each once, in the list's order. Null
 * stays null: the person was never asked (the main screen asks once).
 */
export function tidyInterests(values: readonly unknown[] | null | undefined): InterestId[] | null {
  if (values == null) return null;
  const chosen = new Set(values.filter(isInterest));
  return INTERESTS.map((interest) => interest.id).filter((id) => chosen.has(id));
}
