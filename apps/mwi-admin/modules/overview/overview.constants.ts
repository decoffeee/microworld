import type { OrderStatus } from "@/modules/orders";

/**
 * The dashboard's words and its two windows.
 *
 * Most of what is here exists to keep a figure honest. A dashboard is the one
 * screen where a number with no caveat gets acted on immediately, so every
 * caveat this page owes is a string in this file rather than a decision left
 * to whoever reads the tile.
 */

export const OVERVIEW_HEADING = "Overview";

/** `DESIGN.md` Part 2 — the one question the page answers. */
export const OVERVIEW_LEAD = "What needs a human right now?";

/**
 * The three statuses that mean "somebody has to do something".
 *
 * `shipped` is **not** among them: it is in a courier's hands, and nothing on
 * this screen can move it. `delivered` and the two closed states are finished.
 * A tile that counted all eight would count the whole shop and mean nothing.
 */
export const ACTIONABLE_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
];

/**
 * The tile that is a count and reads like one.
 *
 * The requirement asked for "unpaid or partial order **value**", and
 * `meta.count` cannot give it: a rupee total needs every matching order
 * fetched and summed client-side, which is exactly the pattern this page is
 * forbidden to use. So the tile counts orders and its label says "orders", not
 * "value" — recorded as surviving RED in the requirements, and the honest
 * version ships now.
 */
export const UNSETTLED_TILE_LABEL = "Orders unpaid or part-paid";

export const UNSETTLED_TILE_NOTE =
  "A count, not a rupee total — see the note below.";

/**
 * Said once, under the tiles.
 *
 * `DESIGN.md` Part 3, Truth. These figures come from **separate queries that
 * do not agree with each other to the second**, and the page cannot pretend
 * otherwise. Acting confidently on a lie is worse than acting slowly on the
 * truth.
 */
export const FRESHNESS_NOTE =
  "Each figure is counted separately, so they are accurate to within a few seconds of each other rather than to the same instant.";

/**
 * The chart's window.
 *
 * Thirty days because that is what `BitColumns` is drawn for — thirty columns
 * at a readable width across a full-bleed card.
 */
export const VOLUME_DAYS = 30;

/**
 * How many order rows the chart reads.
 *
 * The queue has no date filter and no aggregate, so the window is built by
 * reading a page of the newest orders and bucketing them by `placed_at`. This
 * is the one place the page fetches rows rather than a count, and it is capped:
 * a busy shop's thirty days will not fit, and the chart says so rather than
 * drawing a flat left-hand side that looks like thirty quiet days.
 */
export const VOLUME_SAMPLE_SIZE = 200;

export const VOLUME_TRUNCATED_NOTE =
  "More orders than this window holds — the earliest days are cut off, not empty.";

/** How many rows each exception strip shows before "see all". */
export const STRIP_ROWS = 5;

export const EMPTY_NOTE = "Nothing needs attention.";
