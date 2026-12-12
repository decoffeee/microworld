/**
 * The dashboard's words.
 *
 * A dashboard is the one screen where a number with no caveat gets acted on
 * immediately, so every caveat this page owes is a string in this file rather
 * than a decision left to whoever reads the tile.
 */

export const OVERVIEW_HEADING = "Overview";

/** `DESIGN.md` Part 2 — the one question the page answers. */
export const OVERVIEW_LEAD =
  "What in the catalogue and the storefront needs you today?";

/**
 * Said once, under the tiles.
 *
 * `DESIGN.md` Part 3, Truth. These figures come from **separate queries that
 * do not agree with each other to the second**, and the page cannot pretend
 * otherwise.
 */
export const FRESHNESS_NOTE =
  "Each figure is counted separately, so they are accurate to within a few seconds of each other rather than to the same instant.";

/** How many rows each exception strip shows before "see all". */
export const STRIP_ROWS = 5;

/** Cells in a "Running out" row's stock meter — the threshold is the full bar. */
export const STOCK_CELLS = 10;

export const EMPTY_NOTE = "Nothing needs you right now.";

/** A live campaign ending inside this many hours goes on "Needs attention". */
export const ENDING_SOON_HOURS = 48;
