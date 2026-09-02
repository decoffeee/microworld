"use client";

import { Stack } from "@peppermint/ui";

import { cellsFor, formatCount, formatScore } from "../../brief.utils";
import { DottedBaseline } from "../dotted-baseline";
import { SectionHeading } from "../section-heading";

import board from "../../brief.module.css";
import classes from "./DotHistogram.module.css";
import type { DotHistogramProps } from "./DotHistogram.types";

const WIDTH = 360;
const HEIGHT = 236;
const CELL = 5;
const GAP = 2;
const PER_DOT = 8;
const BIN_WIDTH = 0.1;
const AXIS = ["−1.0", "−0.5", "0", "+0.5", "+1.0"];

/**
 * The distribution of item-level scores as columns of cells.
 *
 * Red below zero, ink above, grey for the two bins either side of it — the
 * colour is the sign of the score, which is the one thing a reader takes from
 * a distribution at a glance. The mean is a solid stem and the median a
 * dashed one, both labelled, so the shape's skew is visible as the gap
 * between them.
 */
export function DotHistogram({ distribution }: DotHistogramProps) {
  const { bins, mean, median, count, reading } = distribution;
  const columnWidth = Math.floor(
    (WIDTH - GAP * (bins.length - 1)) / Math.max(1, bins.length),
  );
  const step = columnWidth + GAP;
  const centre = (index: number) => index * step + columnWidth / 2;
  const meanIndex = binOf(mean, bins.length);
  const medianIndex = binOf(median, bins.length);
  const zeroIndex = bins.length / 2;

  return (
    <Stack component="section" gap="sm">
      <SectionHeading
        aside={`${formatCount(count)} items · one cell = ${PER_DOT}`}
        title="Score distribution"
      />

      <svg
        aria-label={`Distribution of ${formatCount(count)} item scores from −1 to +1. Mean ${formatScore(mean)}, median ${formatScore(median)}.`}
        className={classes.root}
        role="img"
        shapeRendering="crispEdges"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      >
        <DottedBaseline width={WIDTH} y={HEIGHT - 2} />
        {bins.map((value, index) => {
          const tone =
            index < zeroIndex - 1
              ? classes.negative
              : index > zeroIndex
                ? classes.positive
                : classes.neutral;
          return (
            <g key={index}>
              {Array.from({ length: cellsFor(value, PER_DOT) }, (_, cell) => (
                <rect
                  className={tone}
                  height={CELL}
                  key={cell}
                  width={columnWidth}
                  x={index * step}
                  y={HEIGHT - 2 - (cell + 1) * (CELL + GAP)}
                />
              ))}
            </g>
          );
        })}

        <rect
          className={classes.stem}
          height={HEIGHT - 2}
          width={2}
          x={centre(meanIndex) - 1}
          y={0}
        />
        <text
          className={classes.label}
          textAnchor="end"
          x={centre(meanIndex) - 6}
          y={10}
        >
          MEAN {formatScore(mean)}
        </text>

        <line
          className={classes.dashed}
          x1={centre(medianIndex)}
          x2={centre(medianIndex)}
          y1={0}
          y2={HEIGHT - 2}
        />
        <text className={classes.labelQuiet} x={centre(medianIndex) + 6} y={10}>
          MEDIAN {formatScore(median)}
        </text>
      </svg>

      <div className={classes.axis}>
        {AXIS.map((tick) => (
          <span className={board.eyebrow} key={tick}>
            {tick}
          </span>
        ))}
      </div>

      <p className={board.caption}>{reading}</p>
    </Stack>
  );
}

/** The bin a score falls in, clamped to the histogram's range. */
function binOf(score: number, bins: number): number {
  const index = Math.floor((score + 1) / BIN_WIDTH);
  return Math.min(bins - 1, Math.max(0, index));
}
