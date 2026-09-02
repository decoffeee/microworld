"use client";

import { Stack } from "@peppermint/ui";

import { DottedBaseline } from "../dotted-baseline";
import { SectionHeading } from "../section-heading";

import board from "../../brief.module.css";
import classes from "./HourlyColumns.module.css";
import type { HourlyColumnsProps } from "./HourlyColumns.types";

const WIDTH = 380;
const PLOT_HEIGHT = 120;
const AXIS_HEIGHT = 14;
const COLUMN_GAP = 3;
const INSET = 2;
const TICKS = [0, 6, 12, 18, 23];

/**
 * Mentions by hour of day: today as a narrow ink column inside the seven-day
 * mean's wide grey one.
 *
 * One scale, two series, the comparison made by nesting rather than by two
 * charts side by side. The hours the API flagged go red — a broadcast repeat,
 * a spike — and nothing else on the chart is coloured.
 */
export function HourlyColumns({ hourly }: HourlyColumnsProps) {
  const { mean, today, flaggedFrom, reading } = hourly;
  const hours = Math.max(mean.length, today.length);
  const columnWidth = Math.max(
    INSET * 2 + 2,
    Math.floor((WIDTH - COLUMN_GAP * (hours - 1)) / Math.max(1, hours)),
  );
  const max = Math.max(1, ...mean, ...today);
  const height = PLOT_HEIGHT + AXIS_HEIGHT;
  const tall = (value: number) =>
    Math.round((value / max) * (PLOT_HEIGHT - 14));

  return (
    <Stack component="section" gap="sm">
      <SectionHeading
        aside={
          <span className={classes.legend}>
            <span className={classes.swatch}>
              <span
                aria-hidden
                className={[classes.chip, classes.todayChip].join(" ")}
              />
              Today
            </span>
            <span className={classes.swatch}>
              <span
                aria-hidden
                className={[classes.chip, classes.meanChip].join(" ")}
              />
              7d mean
            </span>
          </span>
        }
        title="Hour of day"
      />

      <svg
        aria-label="Mentions by hour of day, today against the seven-day mean."
        className={classes.root}
        role="img"
        shapeRendering="crispEdges"
        viewBox={`0 0 ${WIDTH} ${height}`}
      >
        <DottedBaseline width={WIDTH} y={PLOT_HEIGHT - 2} />
        {Array.from({ length: hours }, (_, hour) => {
          const x = hour * (columnWidth + COLUMN_GAP);
          const meanHeight = tall(mean[hour] ?? 0);
          const todayHeight = tall(today[hour] ?? 0);
          const flagged = flaggedFrom !== null && hour >= flaggedFrom;
          return (
            <g key={hour}>
              <rect
                className={classes.mean}
                height={meanHeight}
                width={columnWidth}
                x={x}
                y={PLOT_HEIGHT - 2 - meanHeight}
              />
              <rect
                className={flagged ? classes.flagged : classes.today}
                height={todayHeight}
                width={columnWidth - INSET * 2}
                x={x + INSET}
                y={PLOT_HEIGHT - 2 - todayHeight}
              />
            </g>
          );
        })}
        {TICKS.filter((tick) => tick < hours).map((tick) => (
          <text
            className={classes.axis}
            key={tick}
            textAnchor="middle"
            x={tick * (columnWidth + COLUMN_GAP) + columnWidth / 2}
            y={height - 2}
          >
            {String(tick).padStart(2, "0")}
          </text>
        ))}
      </svg>

      <p className={board.caption}>{reading}</p>
    </Stack>
  );
}
