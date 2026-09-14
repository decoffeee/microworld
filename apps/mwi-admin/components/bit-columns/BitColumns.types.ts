/**
 * One day of volume, split three ways. Counts, not shares.
 *
 * **Inherited shape, awaiting Phase 8.** This type — and the three-segment
 * column the component draws from it — came across with the chart from the
 * media-intelligence app it was cloned from, where the three parts were
 * negative, neutral and positive sentiment. It lived in a `_shared/` folder
 * that spoke that vocabulary; the folder is gone, so the type is here, where a
 * component's own types belong.
 *
 * Phase 8 (`.todo/implementation-admin.md`) reshapes it: the admin's daily
 * volume is **orders per day**, and its interesting split is order status, not
 * polarity. The arithmetic underneath — the largest-remainder cell allocation
 * and the scale that keeps the tallest day inside the plot — is what is worth
 * keeping, and it is indifferent to what the three parts mean.
 *
 * It is left as-is rather than renamed to something neutral now, because a
 * rename that does not know the real field names yet would have to happen
 * twice.
 */
export interface DayVolume {
  /** ISO date. */
  date: string;
  negative: number;
  neutral: number;
  positive: number;
}

export interface BitColumnsProps {
  /** One entry per day, oldest first. */
  days: DayVolume[];
}
