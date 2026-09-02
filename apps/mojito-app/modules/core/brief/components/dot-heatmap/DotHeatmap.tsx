"use client";

import { Stack } from "@peppermint/ui";

import { formatCount } from "../../brief.utils";
import { SectionHeading } from "../section-heading";

import board from "../../brief.module.css";
import classes from "./DotHeatmap.module.css";
import type { DotHeatmapProps } from "./DotHeatmap.types";

const CELL = 18;
const GAP = 8;
const LABEL_WIDTH = 96;
const HEADER_HEIGHT = 16;
/** Square size per step; zero is a 4px dot, never an empty cell. */
const SIZES = [4, 8, 12, 15, 18];

/**
 * Items per channel per day as squares that grow and darken together.
 *
 * Two channels carrying the same magnitude look the same, so the reader can
 * compare across rows; size and grey step move in lockstep so the encoding
 * survives print and colour-blindness (DESIGN.md Layer 4). A zero is drawn as
 * the smallest dot rather than left blank — an empty cell would read as
 * missing data, and "nothing was published" is data.
 */
export function DotHeatmap({ matrix }: DotHeatmapProps) {
  const { channels, days, counts, reading } = matrix;
  const max = Math.max(1, ...counts.flat());
  const width = LABEL_WIDTH + days.length * (CELL + GAP);
  const height = HEADER_HEIGHT + channels.length * (CELL + GAP);
  const stepClasses = [
    classes.step0,
    classes.step1,
    classes.step2,
    classes.step3,
    classes.step4,
  ];

  return (
    <Stack component="section" gap="sm">
      <SectionHeading
        aside="items · size and tone scale"
        title="Channel × day"
      />

      <svg
        aria-label={`Items per channel per day across ${channels.join(", ")}.`}
        className={classes.root}
        role="img"
        shapeRendering="crispEdges"
        viewBox={`0 0 ${width} ${height}`}
        width={width}
      >
        {days.map((day, column) => (
          <text
            className={classes.header}
            key={day}
            textAnchor="middle"
            x={LABEL_WIDTH + column * (CELL + GAP) + CELL / 2}
            y={10}
          >
            {day.toUpperCase()}
          </text>
        ))}

        {channels.map((channel, row) => {
          const y = HEADER_HEIGHT + row * (CELL + GAP);
          return (
            <g key={channel}>
              <text className={classes.rowLabel} x={0} y={y + CELL / 2 + 4}>
                {channel}
              </text>
              {days.map((day, column) => {
                const value = counts[row]?.[column] ?? 0;
                const step =
                  value === 0 ? 0 : Math.min(4, Math.ceil((value / max) * 4));
                const size = SIZES[step] ?? 4;
                const x = LABEL_WIDTH + column * (CELL + GAP);
                return (
                  <rect
                    className={stepClasses[step]}
                    height={size}
                    key={day}
                    width={size}
                    x={x + (CELL - size) / 2}
                    y={y + (CELL - size) / 2}
                  >
                    <title>
                      {channel} · {day}: {formatCount(value)}
                    </title>
                  </rect>
                );
              })}
            </g>
          );
        })}
      </svg>

      <p className={board.caption}>{reading}</p>
    </Stack>
  );
}
