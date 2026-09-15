import type { ReactNode } from "react";

export interface StatTilesProps {
  /** How many tiles sit on a row at full width. Halves, then halves again. */
  columns?: 3 | 4 | 5 | 6;
  children: ReactNode;
}

export interface StatTileProps {
  /** The name of the figure, in the operator's words. */
  label: string;
  /** The figure itself. A number, already formatted. */
  value: ReactNode;
  /** One line of context under it — a second count, a delta, a warning. */
  note?: ReactNode;
  /**
   * Which voice the value is set in.
   *
   * `figure` is the dot-matrix face and is for a number. `mono` is for a value
   * that is not one — a ratio, an age, a list of what depends on this — where
   * the dot-matrix face would be setting words in a typeface meant for digits.
   */
  voice?: "figure" | "mono";
}
