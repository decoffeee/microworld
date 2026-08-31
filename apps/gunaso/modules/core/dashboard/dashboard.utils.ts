import type { MetricIntent, Tone } from "./dashboard.types";

/**
 * Formatters and the tone vocabulary, in one place so a number never reads two
 * ways on the same screen.
 *
 * The locale is pinned rather than left to the browser: the module is client-only
 * today, but a fixed locale keeps a grouped thousand from turning into a decimal
 * point the day any of this renders on the server.
 */
const LOCALE = "en-US";

const integerFormatter = new Intl.NumberFormat(LOCALE, {
  maximumFractionDigits: 0,
});

const compactFormatter = new Intl.NumberFormat(LOCALE, {
  notation: "compact",
  maximumFractionDigits: 1,
});

const clockFormatter = new Intl.DateTimeFormat(LOCALE, {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const dayFormatter = new Intl.DateTimeFormat(LOCALE, {
  weekday: "long",
  day: "numeric",
  month: "long",
});

/** "1,284" — the default for any count an operator may need to read exactly. */
export function formatCount(value: number): string {
  return integerFormatter.format(value);
}

/** "1.3k" — axis ticks and tooltips only, where the exact digit does not matter. */
export function formatCompact(value: number): string {
  return compactFormatter.format(value);
}

/** "+6.2%" / "-4.0%". Returns null when there is no baseline to compare against. */
export function formatDelta(deltaPct: number | null): string | null {
  if (deltaPct === null) return null;
  const sign = deltaPct > 0 ? "+" : "";
  return `${sign}${deltaPct.toFixed(1)}%`;
}

/**
 * The tone a delta should wear.
 *
 * Direction alone means nothing: more grievances resolved is good, more open is
 * not. The caller states the intent; this decides the colour.
 */
export function toneForDelta(
  deltaPct: number | null,
  intent: MetricIntent,
): Tone {
  if (deltaPct === null || deltaPct === 0) return "neutral";
  const rising = deltaPct > 0;
  const good = intent === "higher-is-better" ? rising : !rising;
  return good ? "positive" : "warning";
}

/**
 * Mantine palette key for a tone.
 *
 * Grey for neutral is deliberate — on a signal board, colour that means nothing
 * spends the attention the exceptions need (DESIGN.md Layer 4).
 */
const TONE_COLORS: Record<Tone, string> = {
  neutral: "gray",
  positive: "teal",
  warning: "orange",
  critical: "red",
};

export function toneColor(tone: Tone): string {
  return TONE_COLORS[tone];
}

/** "14:32" — an absolute clock, so the freshness stamp never goes stale itself. */
export function formatClock(iso: string): string {
  return clockFormatter.format(new Date(iso));
}

/** "Friday, 7 August" — the rail's date line. */
export function formatDay(iso: string): string {
  return dayFormatter.format(new Date(iso));
}
