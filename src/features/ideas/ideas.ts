// Ideas for what to do together, shown on the main screen from the organiser's interests (the
// owner's decisions of 18 and 19 December: everyday outings written by us, not by the AI, so they cost
// nothing and say nothing we haven't read). The ideas themselves, with their details, are in
// drafts.ts. Each starts a sentence for Metz AI, for the organiser to finish with the place and the
// time.
import { INTERESTS, type InterestId } from '@/features/account/interests';

import { IDEA_DRAFTS, ideaId, type IdeaDraft } from './drafts';

export type Idea = IdeaDraft & {
  /** The interest and its place in that interest's list: stable, for React keys. */
  id: string;
  interest: InterestId;
};

export const IDEAS: readonly Idea[] = INTERESTS.flatMap(({ id }) =>
  (IDEA_DRAFTS[id] ?? []).map((draft, n) => ({ ...draft, id: ideaId(id, n), interest: id })),
);

// A small seeded random number generator (mulberry32): the same seed gives the same ideas, so the
// main screen doesn't change them at every render, only when asked ("Other ideas").
function randomFrom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * `count` ideas for these interests: as many different interests as possible (one idea from each in
 * a shuffled order, then a second from each, and so on), and when the chosen ones run out, ideas from
 * the others. With no interests (never asked, or skipped), from every interest. The same seed gives
 * the same ideas.
 */
export function ideasFor(interests: readonly InterestId[] | null, seed: number, count = 4): Idea[] {
  const random = randomFrom(seed);
  const chosen = new Set(interests ?? []);
  const pick = (ids: readonly InterestId[]) => {
    const lists = shuffled(ids, random).map((id) =>
      shuffled(
        IDEAS.filter((idea) => idea.interest === id),
        random,
      ),
    );
    const out: Idea[] = [];
    for (let round = 0; lists.some((list) => round < list.length); round++) {
      for (const list of lists) if (round < list.length) out.push(list[round]);
    }
    return out;
  };
  const all = INTERESTS.map((interest) => interest.id);
  const first = pick(all.filter((id) => chosen.has(id)));
  const rest = pick(all.filter((id) => !chosen.has(id)));
  return [...first, ...rest].slice(0, Math.max(0, count));
}
