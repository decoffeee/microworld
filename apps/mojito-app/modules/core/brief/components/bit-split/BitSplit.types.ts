import type { SentimentSplit } from "../../brief.types";

export interface BitSplitProps {
  split: SentimentSplit;
  /** Available width in px. The bar draws as many whole cells as fit. */
  width: number;
  /** Cell size in px. 4 under a title, 6 in a ledger row. */
  cell?: number;
}
