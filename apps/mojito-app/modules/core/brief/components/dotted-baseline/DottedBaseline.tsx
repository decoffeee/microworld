"use client";

import classes from "./DottedBaseline.module.css";
import type { DottedBaselineProps } from "./DottedBaseline.types";

const DOT = 2;
const STEP = 4;

/**
 * Every chart's baseline: a run of 2px cells, not a stroke.
 *
 * A solid rule would be the one line on the board that is not made of
 * squares, and a dashed one reads as a projection. Rendered inside a parent
 * `<svg>`; it is a group, not a chart.
 */
export function DottedBaseline({
  width,
  y,
  x = 0,
  vertical = false,
}: DottedBaselineProps) {
  const count = Math.floor(width / STEP);
  return (
    <g aria-hidden>
      {Array.from({ length: count }, (_, index) => (
        <rect
          className={classes.dot}
          height={DOT}
          key={index}
          width={DOT}
          x={vertical ? x : x + index * STEP}
          y={vertical ? y + index * STEP : y}
        />
      ))}
    </g>
  );
}
