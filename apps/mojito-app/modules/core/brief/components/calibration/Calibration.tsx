"use client";

import { Stack } from "@peppermint/ui";

import { formatCount, formatScore } from "../../brief.utils";
import { DottedBaseline } from "../dotted-baseline";
import { SectionHeading } from "../section-heading";

import board from "../../brief.module.css";
import classes from "./Calibration.module.css";
import type { CalibrationProps } from "./Calibration.types";

const SIZE = 200;
const PAD = 18;
const DIAGONAL_STEP = 5;
const BASE_SQUARE = 6;
const PER_FORECAST = 2;

/**
 * Forecast against observed on a dotted square, with the diagonal as the line
 * of perfect calibration.
 *
 * Square size is the bucket count, so a lone forecast cannot pull the eye.
 * Above the diagonal the machine was under-confident (ink); below it,
 * over-confident (red) — the one place on the board where red means "we were
 * wrong about ourselves". The Brier score beside it is the same story as a
 * number.
 */
export function Calibration({ calibration }: CalibrationProps) {
  if (!calibration) {
    return (
      <Stack component="section" gap="sm">
        <SectionHeading title="Forecast calibration" />
        <p className={board.caption}>
          No forecasts have resolved yet. The plot fills in as they are marked
          right or wrong.
        </p>
      </Stack>
    );
  }

  const inner = SIZE - PAD * 2;
  const x = (pct: number) => PAD + (pct / 100) * inner;
  const y = (pct: number) => PAD + inner - (pct / 100) * inner;

  return (
    <section className={classes.layout}>
      <Stack gap="sm">
        <SectionHeading title="Forecast calibration" />
        <div className={classes.stat}>
          <span className={board.eyebrow}>Brier score</span>
          <span className={[board.figure, classes.brier].join(" ")}>
            {formatScore(calibration.brier)}
          </span>
        </div>
        <div className={classes.stat}>
          <span className={board.eyebrow}>Resolved</span>
          <span className={[board.mono, classes.resolved].join(" ")}>
            {formatCount(calibration.resolved)} ·{" "}
            {formatCount(calibration.right)} right
          </span>
        </div>
        <p className={board.caption}>{calibration.reading}</p>
      </Stack>

      <svg
        aria-label={`Forecast calibration: ${calibration.right} of ${calibration.resolved} resolved forecasts were right, Brier score ${formatScore(calibration.brier)}.`}
        className={classes.plot}
        role="img"
        shapeRendering="crispEdges"
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        width={SIZE}
      >
        <DottedBaseline width={inner} x={PAD} y={SIZE - PAD} />
        <DottedBaseline vertical width={inner} x={PAD} y={PAD} />
        {Array.from(
          { length: Math.floor(inner / DIAGONAL_STEP) + 1 },
          (_, k) => (
            <rect
              className={classes.diagonal}
              height={2}
              key={k}
              width={2}
              x={PAD + k * DIAGONAL_STEP}
              y={PAD + inner - k * DIAGONAL_STEP}
            />
          ),
        )}
        {calibration.buckets.map((bucket, index) => {
          const size = BASE_SQUARE + bucket.count * PER_FORECAST;
          const over = bucket.observedPct < bucket.forecastPct;
          return (
            <rect
              className={over ? classes.over : classes.under}
              height={size}
              // Two cohorts can share a rounded forecast percentage; the
              // position in the list is what makes a bucket unique.
              key={`${index}-${bucket.forecastPct}`}
              width={size}
              x={x(bucket.forecastPct) - size / 2}
              y={y(bucket.observedPct) - size / 2}
            >
              <title>
                Forecast {bucket.forecastPct}% · observed {bucket.observedPct}%
                · {bucket.count} forecasts
              </title>
            </rect>
          );
        })}
        <text
          className={classes.axis}
          textAnchor="end"
          x={SIZE - PAD}
          y={SIZE - 4}
        >
          FORECAST →
        </text>
        <text
          className={classes.axis}
          textAnchor="end"
          transform={`rotate(-90 ${PAD - 6} ${PAD + 4})`}
          x={PAD - 6}
          y={PAD + 4}
        >
          OBSERVED →
        </text>
      </svg>
    </section>
  );
}
