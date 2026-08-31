/** Date helpers shared across packages and apps. */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;

/** Thresholds in ascending order — the first one the elapsed time fits wins. */
const UNITS: Array<{
  limit: number;
  divisor: number;
  unit: Intl.RelativeTimeFormatUnit;
}> = [
  { limit: MINUTE, divisor: 1000, unit: "second" },
  { limit: HOUR, divisor: MINUTE, unit: "minute" },
  { limit: DAY, divisor: HOUR, unit: "hour" },
  { limit: WEEK, divisor: DAY, unit: "day" },
  { limit: MONTH, divisor: WEEK, unit: "week" },
  { limit: YEAR, divisor: MONTH, unit: "month" },
  { limit: Infinity, divisor: YEAR, unit: "year" },
];

export interface FormatRelativeOptions {
  /** What "now" means. Defaults to the current time. Pass it to keep output deterministic in tests. */
  now?: Date | number;
  /** BCP-47 tag handed to `Intl.RelativeTimeFormat`. Defaults to the runtime locale. */
  locale?: string;
}

/**
 * Renders a date as elapsed time relative to now — "5 minutes ago", "in 2 days".
 *
 * Built on `Intl.RelativeTimeFormat` rather than a date library so the package
 * keeps its zero-dependency contract, and so the phrasing follows the reader's
 * locale instead of a hardcoded English table.
 *
 * Anything under a minute reads "just now": second-level precision on an
 * "Edited …" label is noise the operator cannot act on, and it would force the
 * label to re-render every tick to stay honest.
 *
 * An unparseable date returns an empty string — a header label is not the place
 * to surface a data-quality problem, and the caller renders nothing for "".
 */
export function formatRelative(
  value: string | number | Date,
  options: FormatRelativeOptions = {},
): string {
  const target = value instanceof Date ? value : new Date(value);
  const timestamp = target.getTime();
  if (Number.isNaN(timestamp)) return "";

  const nowValue = options.now ?? Date.now();
  const now = nowValue instanceof Date ? nowValue.getTime() : nowValue;
  const delta = timestamp - now;
  const magnitude = Math.abs(delta);

  if (magnitude < MINUTE) return "just now";

  const { divisor, unit } =
    UNITS.find(({ limit }) => magnitude < limit) ?? UNITS[UNITS.length - 1]!;

  const formatter = new Intl.RelativeTimeFormat(options.locale, {
    numeric: "auto",
  });
  return formatter.format(Math.round(delta / divisor), unit);
}
