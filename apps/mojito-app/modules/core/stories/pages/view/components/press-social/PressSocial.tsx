"use client";

import { Stack } from "@peppermint/ui";

import { Caption, SectionHeading, StepChart } from "@/components";
import { formatSigned } from "@/lib/format";

import type { PressSocialProps } from "./PressSocial.types";

const CHART_WIDTH = 340;
const CHART_HEIGHT = 150;

/**
 * Press against social, on one clock and one scale.
 *
 * The comparison the whole product exists to make. A story the press has moved
 * on from and social has not is a different problem from one nobody has picked
 * up, and a single sentiment number cannot tell them apart — it averages the two
 * into a figure that describes neither.
 *
 * One chart with two series rather than two charts side by side: the point is
 * the *gap* between the lines, and two charts make the reader estimate it across
 * a gutter. Each line is labelled at its end, so no legend is needed and no
 * colour has to carry identity.
 */
export function PressSocial({ divergence }: PressSocialProps) {
  const pressNet = divergence.press[divergence.press.length - 1] ?? 0;
  const socialNet = divergence.social[divergence.social.length - 1] ?? 0;

  return (
    <Stack component="section" gap="sm">
      <SectionHeading aside="net sentiment · 24h" title="Press and social" />
      <StepChart
        fromLabel={divergence.from}
        height={CHART_HEIGHT}
        label={`Press net sentiment ${formatSigned(pressNet)} against social ${formatSigned(socialNet)}, ${divergence.from} to ${divergence.to}`}
        series={[
          {
            id: "press",
            values: divergence.press,
            tone: "ink",
            endLabel: `Press ${formatSigned(pressNet)}`,
          },
          {
            id: "social",
            values: divergence.social,
            tone: "grey",
            endLabel: `Social ${formatSigned(socialNet)}`,
          },
        ]}
        toLabel={divergence.to}
        width={CHART_WIDTH}
      />
      <Caption>{divergence.reading}</Caption>
    </Stack>
  );
}
