"use client";

import { Stack } from "@peppermint/ui";

import { cellsFor, formatCount } from "../../brief.utils";
import { DottedBaseline } from "../dotted-baseline";
import { SectionHeading } from "../section-heading";

import board from "../../brief.module.css";
import classes from "./BitColumns.module.css";
import type { BitColumnsProps } from "./BitColumns.types";

const WIDTH = 700;
const HEIGHT = 236;
const CELL = 4;
const GAP = 2;
const COLUMN_GAP = 6;
const PER_CELL = 12;
const TICK_EVERY = 7;

/**
 * Thirty days of volume as stacked cells: positive at the foot in ink,
 * neutral in grey, negative on top in red.
 *
 * Height is a count, so the reader can literally count it — one cell is
 * twelve items, and the caption says so. The recall days run to the top of
 * the plot on purpose: a scale that flattered them would hide the one thing
 * the chart is for.
 *
 * The four readings under it are derived here rather than sent by the API,
 * because they are arithmetic on the series the chart already has.
 */
export function BitColumns({ days }: BitColumnsProps) {
  const columnWidth = Math.max(
    CELL,
    Math.floor(
      (WIDTH - COLUMN_GAP * (days.length - 1)) / Math.max(1, days.length),
    ),
  );
  const step = CELL + GAP;
  const totals = days.map((d) => d.negative + d.neutral + d.positive);
  const readings = summarise(days, totals);

  return (
    <Stack component="section" gap="sm">
      <SectionHeading
        aside={
          <span className={classes.legend}>
            <Swatch className={classes.negative} label="Negative" />
            <Swatch className={classes.neutral} label="Neutral" />
            <Swatch className={classes.positive} label="Positive" />
            <span>· one cell = {PER_CELL} items</span>
          </span>
        }
        title="Daily volume · 30 days"
      />

      <svg
        aria-label={`Daily items over ${days.length} days, split by polarity. Peak ${formatCount(readings.peak)}.`}
        className={classes.root}
        role="img"
        shapeRendering="crispEdges"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      >
        <DottedBaseline width={WIDTH} y={HEIGHT - 2} />
        {days.map((day, index) => {
          const x = index * (columnWidth + COLUMN_GAP);
          let y = HEIGHT - 2;
          const segments = [
            {
              cells: cellsFor(day.positive, PER_CELL),
              className: classes.positive,
            },
            {
              cells: cellsFor(day.neutral, PER_CELL),
              className: classes.neutral,
            },
            {
              cells: cellsFor(day.negative, PER_CELL),
              className: classes.negative,
            },
          ];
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
            <span className={board.eyebrow} key={day.date}>
              {formatAxisDate(day.date)}
            </span>
          ))}
      </div>

      <dl className={classes.readings}>
        <Reading label="Median day" value={formatCount(readings.median)} />
        <Reading
          label="Peak"
          value={`${formatCount(readings.peak)} · ${readings.peakLabel}`}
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
      <dt className={board.eyebrow}>{label}</dt>
      <dd className={[board.mono, classes.readingValue].join(" ")}>{value}</dd>
    </div>
  );
}

function summarise(days: BitColumnsProps["days"], totals: number[]) {
  const sorted = [...totals].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)] ?? 0;
  const peak = Math.max(0, ...totals);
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
  const all = sum(0);
  const recent = sum(Math.max(0, days.length - 3));
  const share = (s: { negative: number; total: number }) =>
    s.total === 0 ? 0 : Math.round((s.negative / s.total) * 100);
  return {
    median,
    peak,
    peakLabel,
    negativeShare: share(all),
    recentNegativeShare: share(recent),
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
