import type { SentimentSplit, StatFormat } from "./brief.types";

/**
 * Formatting and the small geometry every bit chart shares.
 *
 * The charts on the board are counts of squares, so the same three questions
 * come up in each: how many cells is this value, where does this cell sit, and
 * what path joins these points with horizontal and vertical steps only. They
 * are answered here once. Nothing in this file touches the DOM.
 */

const COUNT = new Intl.NumberFormat("en-GB");
// `en`, not `en-GB`: the British compact suffixes are lower-case (`14.2m`),
// and at dot-matrix sizes a lower-case m reads as a smudge. `14.2M` it is.
const COMPACT = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** `1,284` — every integer the board shows. */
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

/** Renders a stat tile's value by its declared format. */
export function formatStat(value: number, format: StatFormat): string {
  switch (format) {
    case "compact":
      return formatCompact(value);
    case "count":
      return formatCount(value);
    case "percent":
      return `${formatCount(value)}%`;
    case "score":
      return formatScore(value);
    case "points":
      return formatCount(value);
  }
}

/** Net share in points: positive minus negative. */
export function netOf(split: SentimentSplit): number {
  return split.positive - split.negative;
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

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------

export interface Point {
  x: number;
  y: number;
}

/**
 * A path through the points using horizontal and vertical steps only.
 *
 * Every line on the board is drawn this way. A curve claims to know what
 * happened between two samples; a step does not, and the board is a series of
 * samples.
 */
export function stepPath(points: Point[]): string {
  const [first, ...rest] = points;
  if (!first) return "";
  return rest.reduce(
    (path, point) => `${path} H${point.x} V${point.y}`,
    `M${first.x} ${first.y}`,
  );
}

/** A linear scale from a value range onto a pixel range. */
export function scale(
  domain: [number, number],
  range: [number, number],
): (value: number) => number {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const span = d1 - d0 || 1;
  return (value) => r0 + ((value - d0) / span) * (r1 - r0);
}

/** How many cells a value fills at `perCell` units each, never fewer than zero. */
export function cellsFor(value: number, perCell: number): number {
  return Math.max(0, Math.round(value / perCell));
}

/**
 * The squares of a bit sparkline: one cell every other column, its row picked
 * by the value at that point in the series.
 */
export function bitTrail(
  values: number[],
  width: number,
  height: number,
  cell = 2,
): Point[] {
  if (values.length === 0) return [];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const columns = Math.floor(width / (cell * 2));
  const y = scale([min, max], [height - cell, 0]);

  return Array.from({ length: columns }, (_, column) => {
    const index = Math.round(
      (column / Math.max(1, columns - 1)) * (values.length - 1),
    );
    return {
      x: column * cell * 2,
      // Snapped to the cell grid, so the trail is dots on a lattice rather
      // than dots on a curve.
      y: Math.round(y(values[index] ?? min) / cell) * cell,
    };
  });
}
