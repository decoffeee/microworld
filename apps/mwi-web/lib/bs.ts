/**
 * Bikram Sambat dates.
 *
 * **The server derives these, not the client.** Every user-facing date in the
 * `orders` app carries a BS twin object alongside its ISO Gregorian timestamp:
 * `placed_at` + `placed_at_bs`, `delivered_at` + `delivered_at_bs`, and
 * `created_at` + `created_at_bs` on each timeline entry. There is no conversion to
 * do here and no calendar library to install — this file only renders what
 * arrived.
 *
 * That matters because BS↔AD conversion is not arithmetic: month lengths vary per
 * year and come from a lookup table. A client-side conversion would drift from the
 * server's for exactly the dates a Nepali shopper would notice.
 */

/** The twin object, exactly as `orders` §3 defines it. English month names. */
export interface BsDate {
  year: number;
  /** 1–12, Baisakh through Chaitra. Not a JS month index. */
  month: number;
  day: number;
  month_name: string;
  /** Pre-rendered by the server, e.g. `"2083 Bhadra 2"`. Prefer this. */
  display: string;
}

/**
 * A `_bs` twin is **`null` whenever its Gregorian source is null** (`orders` §3) —
 * an undelivered order has neither `delivered_at` nor `delivered_at_bs`. So every
 * reader here takes null and returns null; there is no "missing date" error state.
 */
export function formatBs(bs: BsDate | null | undefined): string | null {
  if (!bs) return null;

  // The server's own rendering is authoritative. Reassembling it from the parts
  // would invent a format the rest of the product does not use.
  if (bs.display) return bs.display;

  return `${bs.year} ${bs.month_name} ${bs.day}`;
}

/**
 * Gregorian, for the audience that reads AD. Always in the store's own time
 * zone: pages render on the server too, and a date formatted in the server's
 * zone (often UTC) would differ near midnight from the shopper's browser —
 * a hydration mismatch, and the wrong day for a Kathmandu store.
 */
const STORE_TIME_ZONE = "Asia/Kathmandu";

export function formatAd(
  iso: string | null | undefined,
  options: Intl.DateTimeFormatOptions = {
    year: "numeric",
    month: "short",
    day: "numeric",
  },
): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: STORE_TIME_ZONE,
    ...options,
  }).format(parsed);
}

/**
 * Both calendars, for the one line an order screen shows.
 *
 * AD leads because the timestamps elsewhere in the UI are AD; BS follows in
 * parentheses because it is the calendar the shopper will quote back to the store
 * over the phone. When the twin is absent — which is normal, not exceptional —
 * this degrades to the AD date alone rather than to a gap.
 */
export function formatBoth(
  iso: string | null | undefined,
  bs: BsDate | null | undefined,
): string | null {
  const ad = formatAd(iso);
  const nepali = formatBs(bs);

  if (!ad) return nepali;
  if (!nepali) return ad;
  return `${ad} (${nepali} BS)`;
}

/** Date plus time of day, for a timeline entry where ordering within a day matters. */
export function formatAdDateTime(
  iso: string | null | undefined,
): string | null {
  return formatAd(iso, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
