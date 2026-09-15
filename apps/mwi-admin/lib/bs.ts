/**
 * Bikram Sambat dates — the calendar the store actually runs on.
 *
 * Nepal's official calendar is BS, and an operator in Kathmandu thinks in
 * `2083 Bhadra 2`, not in `2026-08-18`. The backend knows that: several dates
 * arrive as a **pair** — the Gregorian instant and a pre-rendered BS twin.
 *
 * ## This file converts nothing
 *
 * That is the whole point of it. **BS↔AD conversion is a lookup table, not an
 * algorithm** — month lengths vary by year and are published by the government
 * — so a client-side conversion is a table that silently goes wrong at the far
 * end of its range. The backend derives every twin in Nepal Standard Time
 * (UTC+5:45) and hands over `display` already formatted.
 *
 * So there is no conversion here, no `bs-calendar` dependency, and no date
 * arithmetic. There is only the decision of **what to show** — which is the
 * part that is actually ours.
 *
 * ## Where twins appear
 *
 * | Field | Domain | Nullable |
 * | ----- | ------ | -------- |
 * | `placed_at_bs` | `orders` | with `placed_at` |
 * | `delivered_at_bs` | `orders` | with `delivered_at` |
 * | `closed_at_bs` | `orders` | with `closed_at` |
 * | `created_at_bs` (timeline entry) | `orders` | with `created_at` |
 * | `created_at_bs` (audit event) | `audit` | **never null on a stored event** |
 *
 * **A twin is `null` whenever its Gregorian source is null** (`orders` §3).
 *
 * ## Two things that have no twin, and should not be given one
 *
 * - **`company` business hours.** Wall-clock Nepal time, no calendar fields at
 *   all — `company` §3 says so. Hours are not dates.
 * - **`audit` date filters.** `?date_from=` / `?date_to=` take **Gregorian**
 *   `YYYY-MM-DD` even though responses render BS (`audit` §9). **Do not offer a
 *   BS date picker** — it would have to round-trip through a conversion this app
 *   cannot verify. `?fiscal_year=` (`2082/83`) is the BS-aligned range filter,
 *   and it is what exists for the purpose.
 */

import type { BsDate } from "./types";

/**
 * The BS date, as the server rendered it. `"2083 Bhadra 2"`.
 *
 * `display` is used verbatim and never recomposed from `year`/`month_name`/`day`
 * — those three are there for sorting and grouping, not for formatting. If the
 * backend ever changes the format, it changes here for free; a client that
 * rebuilt the string would keep the old one.
 */
export function formatBs(bs: BsDate | null | undefined): string {
  return bs?.display ?? "—";
}

/**
 * Both calendars, BS first. `"2083 Bhadra 2 · 18 Aug 2026"`.
 *
 * BS leads because it is the one the reader reckons in; the Gregorian date
 * trails because it is the one that is comparable with anything outside Nepal —
 * a courier's tracking page, an email, a supplier's invoice.
 *
 * The audit log is the one screen that must show both on every row: `audit` is
 * the record an engineer reads during an incident and an operator reads during a
 * dispute, and those two people do not share a calendar.
 */
export function formatBsWithGregorian(
  bs: BsDate | null | undefined,
  iso: string | null | undefined,
): string {
  const bsPart = bs?.display;
  const adPart = formatGregorian(iso);
  if (bsPart && adPart) return `${bsPart} · ${adPart}`;
  return bsPart ?? adPart ?? "—";
}

/**
 * The Gregorian half. `"18 Aug 2026"`.
 *
 * `en-GB` for day-month-year, which is the order used in Nepal — `18 Aug 2026`,
 * never `Aug 18, 2026`.
 *
 * **`timeZone: "Asia/Kathmandu"`, not the viewer's.** Every timestamp from this
 * backend is UTC, and every BS twin beside it was derived in NPT. Rendering the
 * Gregorian half in the browser's zone would put the two halves of one date on
 * different days for anyone outside Nepal — and the store is in Nepal, so NPT is
 * not a localisation choice, it is the store's own clock.
 */
export function formatGregorian(iso: string | null | undefined): string {
  const date = toDate(iso);
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: NEPAL_TIME_ZONE,
  }).format(date);
}

/**
 * A precise instant, for an audit row or a session's last use.
 * `"18 Aug 2026, 15:15"` — 24-hour, because an audit trail read in sequence
 * should not make the reader parse am/pm.
 */
export function formatGregorianDateTime(
  iso: string | null | undefined,
): string {
  const date = toDate(iso);
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: NEPAL_TIME_ZONE,
  }).format(date);
}

/**
 * The store's clock.
 *
 * Named rather than inlined because it is a fact about the business, not a
 * formatting option: `company`'s `is_open_now` is derived against it and
 * `audit`'s date filters name calendar days in it. A second store in another
 * zone would be a contract change (`company` §9: no multi-branch), so this is
 * one constant and not a setting.
 */
export const NEPAL_TIME_ZONE = "Asia/Kathmandu";

/**
 * The one place an ISO string becomes a `Date`.
 *
 * Guarded because `new Date("nonsense")` yields an `Invalid Date` that formats
 * as the literal string "Invalid Date" rather than throwing — which would ship
 * that phrase into a table cell.
 */
function toDate(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * The calendar day (`YYYY-MM-DD`) an ISO instant falls on **in Nepal**.
 *
 * NPT is a fixed UTC+5:45 offset with no DST, so this is an exact timezone
 * conversion — not the BS↔AD lookup-table problem this file deliberately opts
 * out of. `en-CA` is used because it formats as `YYYY-MM-DD`, which sorts and
 * compares as a string.
 *
 * **Slicing an ISO string is not a substitute.** `"2026-09-15T20:30:00Z"` is
 * already 02:15 on the 16th in Kathmandu, so `iso.slice(0, 10)` puts it on the
 * wrong day. Every Nepali evening — which is most of a shop's takings — lands
 * in the previous day's bucket, and nothing about the result looks wrong.
 *
 * It lives here rather than in a module because two of them need it: `audit`
 * filters by NPT calendar days because its contract says so, and `overview`
 * buckets orders per day.
 */
export function nepalDay(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: NEPAL_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}
