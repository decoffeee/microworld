/**
 * The vocabulary every media module speaks.
 *
 * A tone, a split, a source kind and a channel mean the same thing in the
 * Brief, in Watches and in Stories, so they are defined once here and imported
 * by each. The rule that shaped them is the one the Brief set: the API owns the
 * numbers and the frontend owns their presentation — nothing below is
 * pre-formatted text.
 *
 * This folder is not a module. It has no barrel in `modules/core/index.ts` and
 * is reached by path (`@/modules/core/_shared/media.types`), so importing a
 * shared type never drags a module's components in behind it.
 */

/** How a net sentiment reads. Decides which ink a mark wears. */
export type SentimentTone = "negative" | "positive" | "mixed" | "neutral";

/** One item's polarity — the machine's call, or a human's override of it. */
export type Polarity = "negative" | "neutral" | "positive";

/** Shares of items by polarity, in percent. The three sum to 100. */
export interface SentimentSplit {
  negative: number;
  neutral: number;
  positive: number;
}

/**
 * What kind of outlet a source is — the classification behind "independent".
 *
 * The distinction is the whole point of counting originals separately: one
 * wire story carried by fourteen syndicators is one story, not fourteen.
 */
export type SourceKind =
  "original" | "syndicator" | "aggregator" | "mirror" | "social";

/** The four things the machine can notice on its own. */
export type SignalKind = "spike" | "shift" | "divergence" | "quiet";

/** Where an item came from. A watch collects on one or more of these. */
export type Channel =
  | "press"
  | "broadcast"
  | "social"
  | "forums"
  | "newsletters"
  | "blogs"
  | "video";

/** One day of volume by polarity. Counts, not shares. */
export interface DayVolume {
  /** ISO date. */
  date: string;
  negative: number;
  neutral: number;
  positive: number;
}
