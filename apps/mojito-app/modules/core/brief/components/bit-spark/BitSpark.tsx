"use client";

import { bitTrail } from "../../brief.utils";

import classes from "./BitSpark.module.css";
import type { BitSparkProps } from "./BitSpark.types";

const CELL = 2;
const END_CELL = CELL + 4;

/**
 * A sparkline as a trail of 2px cells with a larger cell at the end.
 *
 * Red when the story is net negative, ink otherwise: the colour is polarity,
 * never identity, so two red trails are two bad stories and not two of the
 * same thing. The shape is what it is for — a number without its recent
 * shape cannot tell "high and falling" from "high and climbing".
 */
export function BitSpark({
  values,
  width,
  height,
  tone = "ink",
  label,
}: BitSparkProps) {
  const trail = bitTrail(values, width, height, CELL);
  const last = trail[trail.length - 1];
  const fill = tone === "red" ? classes.red : classes.ink;

  return (
    <svg
      aria-hidden={label ? undefined : true}
      aria-label={label}
      className={classes.root}
      height={height}
      role={label ? "img" : undefined}
      shapeRendering="crispEdges"
      viewBox={`0 0 ${width} ${height}`}
      width={width}
    >
      {trail.map((point) => (
        <rect
          className={fill}
          height={CELL}
          key={point.x}
          width={CELL}
          x={point.x}
          y={point.y}
        />
      ))}
      {last ? (
        <rect
          className={fill}
          height={END_CELL}
          width={END_CELL}
          x={last.x - 2}
          y={last.y - 2}
        />
      ) : null}
    </svg>
  );
}
