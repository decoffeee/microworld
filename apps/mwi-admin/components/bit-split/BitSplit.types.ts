/**
 * Shares by part, in percent. The three sum to 100.
 *
 * **Inherited shape, no consumer yet.** Like `DayVolume` next door, the three
 * names are the media app's sentiment vocabulary, and they came across with the
 * drawing. Nothing in this admin renders a three-way share bar today — see the
 * component's own note on what it would take to earn one.
 */
export interface SentimentSplit {
  negative: number;
  neutral: number;
  positive: number;
}

export interface BitSplitProps {
  split: SentimentSplit;
  /** Available width in px. The bar draws as many whole cells as fit. */
  width: number;
  /** Cell size in px. 4 under a title, 6 in a ledger row. */
  cell?: number;
}
