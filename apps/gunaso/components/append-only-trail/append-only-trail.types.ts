import type { ReactNode } from "react";

export interface TrailEntry {
  id: string;
  /** Already formatted by the API. e.g. `"04-21 11:26"`. */
  timestamp: string;
  /** Which feed this row came from — rendered as a chip. Optional. */
  source?: string;
  /** What happened, in a sentence. */
  summary: ReactNode;
  /** Who did it. */
  actor?: string;
  /**
   * The reason given, or a before → after line. Rendered dimmed underneath.
   * Never truncated — a reason that has been cut off is worse than no reason.
   */
  detail?: ReactNode;
}

export interface AppendOnlyTrailProps {
  entries: TrailEntry[];
  /**
   * What "nothing here" means for this trail.
   *
   * Every trail's empty state is a different fact — "this classification has
   * never been revised", "no attempt has been made yet" — and a shared
   * "No entries" would be true and useless.
   */
  emptyLabel: string;
  /**
   * Show the source chip column.
   *
   * On by default only for the merged history; a single-feed trail already knows
   * what its rows are and the chip would repeat one word down the page.
   */
  withSource?: boolean;
}
