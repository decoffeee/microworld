/**
 * The one place the fixture files agree.
 *
 * Three modules fabricate their own data until the API exists, and they have to
 * agree or the product does not hold together: the Brief's story links must
 * resolve in Stories, and a story's watch must exist in Watches. Every fixture
 * file takes its ids from here rather than typing them again.
 *
 * This file is deleted with the fixtures at go-live. Nothing outside a
 * `*.fixtures.ts` may import it — a real id comes from the API, not from here.
 */

/** The watches the collector runs on. `northwind` is the Brief's subject. */
export const WATCH_IDS = {
  northwind: "northwind",
  recall: "northwind-recall",
  grocers: "uk-grocers",
  plantBased: "plant-based-launch",
  q1: "q1-results",
} as const;

/** The six stories the Brief's spines link to, in the order it shows them. */
export const STORY_IDS = [
  "recall",
  "sustainability",
  "ceo-interview",
  "harbor",
  "plant-based",
  "union-leeds",
] as const;

/** The sources the Brief's ledger names. Stories draws its items from them. */
export const SOURCE_IDS = [
  "x",
  "reddit-uk",
  "yahoo",
  "bbc",
  "grocer",
  "reuters",
] as const;

export type WatchId = (typeof WATCH_IDS)[keyof typeof WATCH_IDS];
export type StoryId = (typeof STORY_IDS)[number];
export type SourceId = (typeof SOURCE_IDS)[number];

/**
 * A seeded pseudo-random number generator — mulberry32.
 *
 * The **only** randomness any fixture may use. `Math.random()` would make a
 * re-render look like live movement and a screenshot impossible to compare, so
 * a fixture that needs a hundred plausible items asks for them from a fixed
 * seed and gets the same hundred every time.
 *
 * Returns a function producing values in `[0, 1)`.
 */
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
