// The first letter of a name, for the round button that opens the account (InitialButton): one
// character as a person sees it, so an accent, a flag or an emoji with a skin tone isn't cut in half,
// and in capitals where the script has them.

// One character as a person sees it: a flag (two regional indicator letters) or any character that
// isn't a mark, then what joins onto it: marks (accents, variation selectors, a keycap), skin tones,
// the tag letters of a subdivision flag, and emoji joined with a zero-width joiner. The display name
// never starts with a mark (rules.ts).
const FIRST =
  /^(?:[\u{1F1E6}-\u{1F1FF}]{2}|\P{M})(?:\p{M}|[\u{1F3FB}-\u{1F3FF}\u{E0020}-\u{E007F}]|\u200D\P{M})*/u;

export function initialOf(name: string): string {
  const first = name.trim().match(FIRST)?.[0] ?? '';
  const upper = first.toLocaleUpperCase();
  // Some letters become two in capitals (German ß becomes SS): keep those as they are.
  return [...upper].length === [...first].length ? upper : first;
}
