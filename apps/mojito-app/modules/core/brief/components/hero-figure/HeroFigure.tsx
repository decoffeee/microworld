"use client";

import { Stack } from "@peppermint/ui";

import { formatSigned } from "../../brief.utils";
import { Delta } from "../delta";
import { StepChart } from "../step-chart";

import board from "../../brief.module.css";
import classes from "./HeroFigure.module.css";
import type { HeroFigureProps } from "./HeroFigure.types";

const CHART_WIDTH = 690;
const CHART_HEIGHT = 150;

/**
 * The page-level anchor: net sentiment across every story, as a dot-matrix
 * figure with its thirty days beside it.
 *
 * The figure is red only when the number is bad. The reason under it is a
 * sentence, not a badge, and it carries the movement as a glyph plus digits so
 * the direction survives without the colour. The chart is the same series
 * stepped, with the tail from the annotation onward in red — the part of the
 * month the figure is about.
 */
export function HeroFigure({ net }: HeroFigureProps) {
  const negative = net.value < 0;

  return (
    <section aria-labelledby="brief-hero-label" className={board.hero}>
      <Stack gap="xs">
        <h1 className={board.eyebrow} id="brief-hero-label">
          Net sentiment · all stories
        </h1>
        <p
          className={[board.figure, classes.figure].join(" ")}
          data-negative={negative || undefined}
        >
          {formatSigned(net.value)}
        </p>
        <p className={classes.reason}>
          <Delta
            bad={net.deltaPoints < 0}
            unit=" pts"
            value={net.deltaPoints}
          />
          <span>{net.reason}</span>
        </p>
      </Stack>
      <StepChart
        annotation={net.annotation}
        height={CHART_HEIGHT}
        label={`Daily net sentiment over the last ${net.series.length} days, ending at ${formatSigned(net.value)}`}
        series={[
          {
            id: "net",
            values: net.series,
            tone: "ink",
            emphasisFrom: net.annotation?.index,
          },
        ]}
        ticks={net.ticks}
        width={CHART_WIDTH}
      />
    </section>
  );
}
