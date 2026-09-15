/**
 * One day of orders, split three ways. Counts, not shares.
 *
 * The split is **what happened to the order**, not its exact status — eight
 * statuses would be eight indistinguishable bands three pixels tall. Three
 * bands is what a column this size can actually say:
 *
 * - `delivered` — it worked. At the foot, in ink, because it is the base the
 *   rest is read against.
 * - `open` — still moving: pending, confirmed, processing, shipped. Grey,
 *   because an open order is not news.
 * - `fellThrough` — cancelled or returned. On top, in red, and on top
 *   deliberately: a band at the top of a column is the one the eye finds when
 *   scanning a row of thirty, and this is the only band worth finding.
 *
 * Counts rather than percentages because a 50% fall-through on two orders and
 * on two hundred are different emergencies, and a share hides which one this is.
 */
export interface DayOrders {
  /** ISO date. */
  date: string;
  /** Cancelled or returned. */
  fellThrough: number;
  /** Pending, confirmed, processing or shipped. */
  open: number;
  delivered: number;
}

export interface BitColumnsProps {
  /** One entry per day, oldest first. */
  days: DayOrders[];
}
