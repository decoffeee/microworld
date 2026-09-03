"use client";

import { Stack } from "@peppermint/ui";

import { cellsFor } from "@/lib/bit";
import { formatCount } from "@/lib/format";
import type { DayVolume } from "@/modules/core/_shared/media.types";

import { Caption, Eyebrow, Mono } from "../bit-type";
import { DottedBaseline } from "../dotted-baseline";
import { SectionHeading } from "../section-heading";

import classes from "./BitColumns.module.css";
import type { BitColumnsProps } from "./BitColumns.types";

const WIDTH = 700;
const HEIGHT = 236;
const CELL = 4;
const GAP = 2;
const COLUMN_GAP = 6;
/** Items per cell on a normal month. The scale coarsens only when a day would not fit. */
const BASE_PER_CELL = 12;
const TICK_EVERY = 7;
/** Rows the plot can hold: the cell pitch, less the two segment gaps a full column carries. */
const MAX_CELLS = Math.floor((HEIGHT - 2 - GAP * 2) / (CELL + GAP));

/**
 * Thirty days of volume as stacked cells: positive at the foot in ink,
 * neutral in grey, negative on top in red.
 *
 * Height is a count, so the reader can literally count it — and two things
 * keep that claim true. The cells for a day are allocated from the day's
 * total first and then shared out among the three polarities by largest
 * remainder, so a column is never a cell short or a cell over from three
 * roundings that disagree. And the scale is chosen so the tallest day fits:
 * twelve items a cell on a normal month, coarser when a day would run past the
 * plot, with the value printed in the legend either way. A day that climbed
 * over the heading would be worse than a coarser scale.
 *
 * The four readings under it are derived here rather than sent by the API,
 * because they are arithmetic on the series the chart already has.
 */
export function BitColumns({ days }: BitColumnsProps) {
  if (days.length === 0) {
    return (
      <Stack component="section" gap="sm">
        <SectionHeading title="Daily volume" />
        <Caption>No days in the window yet.</Caption>
      </Stack>
    );
  }

  const totals = days.map((d) => d.negative + d.neutral + d.positive);
  const peak = Math.max(0, ...totals);
  const perCell = Math.max(BASE_PER_CELL, Math.ceil(peak / MAX_CELLS));
  const columnWidth = Math.max(
    CELL,
    Math.floor((WIDTH - COLUMN_GAP * (days.length - 1)) / days.length),
  );
  const step = CELL + GAP;
  const readings = summarise(days, totals, peak);

  return (
    <Stack component="section" gap="sm">
      <SectionHeading
        aside={
          <span className={classes.legend}>
            <Swatch className={classes.negative} label="Negative" />
            <Swatch className={classes.neutral} label="Neutral" />
            <Swatch className={classes.positive} label="Positive" />
            <span>· one cell = {perCell} items</span>
          </span>
        }
        // The window is whatever the data covers. A story four days old under a
        // heading that says thirty is a small lie, and this chart's whole claim
        // is that its height can be counted.
        title={`Daily volume · ${days.length} ${days.length === 1 ? "day" : "days"}`}
      />

      <svg
        aria-label={`Daily items over ${days.length} days, split by polarity. Peak ${formatCount(peak)}.`}
        className={classes.root}
        role="img"
        shapeRendering="crispEdges"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      >
        <DottedBaseline width={WIDTH} y={HEIGHT - 2} />
        {days.map((day, index) => {
          const x = index * (columnWidth + COLUMN_GAP);
          const [positive, neutral, negative] = allocateCells(day, perCell);
          const segments = [
            { cells: positive, className: classes.positive },
            { cells: neutral, className: classes.neutral },
            { cells: negative, className: classes.negative },
          ];
          let y = HEIGHT - 2;
          return (
            <g key={day.date}>
              {segments.map((segment) => {
                const rects = Array.from(
                  { length: segment.cells },
                  (_, cell) => {
                    y -= step;
                    return (
                      <rect
                        className={segment.className}
                        height={CELL}
                        key={cell}
                        width={columnWidth}
                        x={x}
                        y={y}
                      />
                    );
                  },
                );
                if (segment.cells > 0) y -= GAP;
                return rects;
              })}
            </g>
          );
        })}
      </svg>

      <div className={classes.axis}>
        {days
          .filter(
            (_, index) => index % TICK_EVERY === 0 || index === days.length - 1,
          )
          .map((day) => (
            <Eyebrow key={day.date}>{formatAxisDate(day.date)}</Eyebrow>
          ))}
      </div>

      <dl className={classes.readings}>
        <Reading label="Median day" value={formatCount(readings.median)} />
        <Reading
          label="Peak"
          value={`${formatCount(peak)} · ${readings.peakLabel}`}
        />
        <Reading
          label="Negative share, 30d"
          value={`${readings.negativeShare}%`}
        />
        <Reading
          label="Negative share, 3d"
          value={`${readings.recentNegativeShare}%`}
        />
      </dl>
    </Stack>
  );
}

/**
 * Cells for a day, as `[positive, neutral, negative]`, summing to the cells
 * the day's total earns. Largest remainder decides where the odd cell goes.
 */
function allocateCells(
  day: DayVolume,
  perCell: number,
): [number, number, number] {
  const parts = [day.positive, day.neutral, day.negative];
  const total = cellsFor(day.positive + day.neutral + day.negative, perCell);
  const raw = parts.map((value) => value / perCell);
  const floors = raw.map(Math.floor);
  let remaining = total - floors.reduce((sum, n) => sum + n, 0);
  const order = raw
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction);
  for (const { index } of order) {
    if (remaining <= 0) break;
    floors[index] = (floors[index] ?? 0) + 1;
    remaining -= 1;
  }
  return [floors[0] ?? 0, floors[1] ?? 0, floors[2] ?? 0];
}

function Swatch({ className, label }: { className?: string; label: string }) {
  return (
    <span className={classes.swatch}>
      <span aria-hidden className={[classes.chip, className].join(" ")} />
      {label}
    </span>
  );
}

function Reading({ label, value }: { label: string; value: string }) {
  return (
    <div className={classes.reading}>
      <Eyebrow component="dt">{label}</Eyebrow>
      <Mono className={classes.readingValue} component="dd">
        {value}
      </Mono>
    </div>
  );
}

function summarise(days: DayVolume[], totals: number[], peak: number) {
  const sorted = [...totals].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)] ?? 0;
  const peakIndex = totals.indexOf(peak);
  const peakLabel =
    peakIndex === totals.length - 1
      ? "today"
      : formatAxisDate(days[peakIndex]?.date ?? "");
  const sum = (from: number) =>
    days.slice(from).reduce(
      (acc, d) => ({
        negative: acc.negative + d.negative,
        total: acc.total + d.negative + d.neutral + d.positive,
      }),
      { negative: 0, total: 0 },
    );
  const share = (s: { negative: number; total: number }) =>
    s.total === 0 ? 0 : Math.round((s.negative / s.total) * 100);
  return {
    median,
    peakLabel,
    negativeShare: share(sum(0)),
    recentNegativeShare: share(sum(Math.max(0, days.length - 3))),
  };
}

/** `4 Aug` from an ISO date. */
function formatAxisDate(iso: string): string {
  if (!iso) return "";
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}
