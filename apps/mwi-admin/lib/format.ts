/**
 * How the app renders numbers, times and dates.
 *
 * The API owns the numbers; this file owns their presentation. Every module
 * formats through here so that `14.2M` is the same `14.2M` on the Brief, in a
 * watch's summary strip and in a story's ledger — and so that a change to how
 * a count reads is one edit, not twenty.
 *
 * Nothing here touches the DOM.
 */

const COUNT = new Intl.NumberFormat("en-GB");

// `en`, not `en-GB`: the British compact suffixes are lower-case (`14.2m`),
// and at dot-matrix sizes a lower-case m reads as a smudge. `14.2M` it is.
const COMPACT = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
/** Past this, a relative age stops helping and the date itself is shorter. */
const RELATIVE_LIMIT_MS = 30 * DAY_MS;

/** `1,284` — every integer the app shows. */
export function formatCount(value: number): string {
  return COUNT.format(value);
}

/** `14.2M` — for reach and anything else that runs past five digits. */
export function formatCompact(value: number): string {
  return COMPACT.format(value);
}

/**
 * `+41` / `−12` / `0`. A real minus sign, not a hyphen — at dot-matrix sizes
 * the hyphen is a single cell and reads as a stray mark.
 */
export function formatSigned(value: number, unit = ""): string {
  if (value === 0) return `0${unit}`;
  const sign = value > 0 ? "+" : "−";
  return `${sign}${formatCount(Math.abs(value))}${unit}`;
}

/** A score in −1…+1 to two places, with the real minus sign. */
export function formatScore(value: number): string {
  const sign = value < 0 ? "−" : "";
  return `${sign}${Math.abs(value).toFixed(2)}`;
}

/** `HH:MM` from an ISO timestamp, in the viewer's zone. */
export function formatClock(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** `Tue 2 Sep 2026` from an ISO timestamp. */
export function formatEdition(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * How long ago, in the shortest form that is still true: `4h ago`, `3d ago`.
 *
 * Freshness is the question these answer — "is this watch still collecting",
 * "how old is this item" — and for that an age beats a timestamp. Past a month
 * it stops helping and the date itself is both shorter and more useful.
 *
 * A timestamp ahead of `now` reads as `just now` rather than a negative age:
 * clock skew between the server and the reader is not news.
 */
export function formatRelative(iso: string, now: Date = new Date()): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";

  const elapsed = now.getTime() - then;
  if (elapsed < MINUTE_MS) return "just now";
  if (elapsed < HOUR_MS) return `${Math.floor(elapsed / MINUTE_MS)}m ago`;
  if (elapsed < DAY_MS) return `${Math.floor(elapsed / HOUR_MS)}h ago`;
  if (elapsed < RELATIVE_LIMIT_MS)
    return `${Math.floor(elapsed / DAY_MS)}d ago`;
  return formatDay(then);
}

function startOfDay(time: number): number {
  const day = new Date(time);
  day.setHours(0, 0, 0, 0);
  return day.getTime();
}

/**
 * When something last happened, in calendar days, the way a person says it:
 * `Today, 14:05` · `Yesterday, 09:30` · `3 days ago` · `2 weeks ago`, then the
 * date itself (`12 Aug`, with the year when it is not this one).
 *
 * Calendar days, not 24-hour blocks: something edited at 23:50 is "Yesterday"
 * at 00:10, which is what the reader means by it.
 */
export function formatDaysAgo(iso: string, now: Date = new Date()): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";

  const days = Math.round(
    (startOfDay(now.getTime()) - startOfDay(then)) / DAY_MS,
  );
  if (days <= 0) return `Today, ${formatClock(iso)}`;
  if (days === 1) return `Yesterday, ${formatClock(iso)}`;
  if (days < 7) return `${days} days ago`;
  if (days < 30) {
    const weeks = Math.floor(days / 7);
    return weeks === 1 ? "1 week ago" : `${weeks} weeks ago`;
  }
  return formatDay(then, yearOf(then) !== now.getFullYear());
}

/** `Tue 2 Sep 2026, 14:05` — the exact moment, for a tooltip under a relative date. */
export function formatMoment(iso: string): string {
  return `${formatEdition(iso)}, ${formatClock(iso)}`;
}

/**
 * A window: `12 Aug – 3 Sep`, or `from 12 Aug` while it is still open.
 *
 * The year appears only when the two ends disagree about it, or when the range
 * is open and the start is not this year — a year on every date is noise on the
 * ninety-nine ranges that sit inside one.
 */
export function formatDateRange(from: string, to: string | null): string {
  const start = new Date(from).getTime();
  if (Number.isNaN(start)) return "";

  if (to === null) {
    const thisYear = new Date().getUTCFullYear();
    const withYear = yearOf(start) !== thisYear;
    return `from ${formatDay(start, withYear)}`;
  }

  const end = new Date(to).getTime();
  if (Number.isNaN(end)) return formatDay(start);

  const spansYears = yearOf(start) !== yearOf(end);
  // An en dash, not a hyphen: this is a range, not a subtraction.
  return `${formatDay(start, spansYears)} – ${formatDay(end, spansYears)}`;
}

/** `12 Aug`, or `12 Aug 2025` when the year has to be said. */
function formatDay(time: number, withYear = false): string {
  return new Date(time).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
  });
}

function yearOf(time: number): number {
  return new Date(time).getFullYear();
}
