"use client";

import { Stack } from "@peppermint/ui";

import { Delta, Eyebrow, Figure, StepChart } from "@/components";
import { formatSigned } from "@/lib/format";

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
        <Eyebrow component="h2" id="brief-hero-label">
          Net sentiment · all stories
        </Eyebrow>
        <Figure
          className={[classes.figure, negative ? classes.negative : ""].join(
            " ",
          )}
          component="p"
        >
          {formatSigned(net.value)}
        </Figure>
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
