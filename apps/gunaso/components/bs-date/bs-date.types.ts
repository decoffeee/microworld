export interface BsDateProps {
  /** Bikram Sambat, `YYYY-MM-DD`. */
  bs: string | null | undefined;
  /** The same instant in the Gregorian calendar. */
  ad: string | null | undefined;
  /**
   * `stacked` — two lines, BS over a dimmed AD. For table cells and kv rows.
   * `inline` — `2083-04-21 (2026-08-05)` on one line. For sentences.
   */
  variant?: "stacked" | "inline";
  /** What the absence means, e.g. `"Not registered"`. */
  emptyLabel?: string;
  size?: "xs" | "sm";
}
