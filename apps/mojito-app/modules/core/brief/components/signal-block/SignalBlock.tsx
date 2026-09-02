"use client";

import { Group, Stack } from "@peppermint/ui";
import {
  ArrowsLeftRightIcon,
  ArrowsOutSimpleIcon,
  LightningIcon,
  MoonIcon,
} from "@peppermint/ui/icons";

import {
  ASSESSMENT_HREF,
  SIGNAL_LABEL,
  STORY_HREF,
} from "../../brief.constants";
import type { SignalKind } from "../../brief.types";
import { formatSigned } from "../../brief.utils";
import { MaybeLink } from "../maybe-link";
import { StepChart } from "../step-chart";

import board from "../../brief.module.css";
import classes from "./SignalBlock.module.css";
import type { SignalBlockProps } from "./SignalBlock.types";

const ICON_SIZE = 13;
const CHART_WIDTH = 340;
const CHART_HEIGHT = 96;

/**
 * The one thing to read first.
 *
 * The region's local anchor is the headline; it is the largest prose on the
 * page and the only serif-free sentence set above body size, which is what
 * keeps it under the hero figure rather than beside it. The chart is the
 * story's press and social sentiment on one scale, labelled at the line end so
 * no legend is needed.
 *
 * One primary action, "Open the story"; "Start an assessment" is the quieter
 * second. Both are text until their routes exist (`brief.constants.ts`).
 */
export function SignalBlock({ signal }: SignalBlockProps) {
  const pressNet = signal.press[signal.press.length - 1] ?? 0;
  const socialNet = signal.social[signal.social.length - 1] ?? 0;

  return (
    <section aria-labelledby="brief-signal-label" className={board.signal}>
      <Stack gap="xs">
        <Group
          className={board.eyebrow}
          component="span"
          gap="xs"
          id="brief-signal-label"
          wrap="nowrap"
        >
          <KindGlyph kind={signal.kind} />
          <span>{SIGNAL_LABEL[signal.kind]} · read first</span>
        </Group>
        <h2 className={classes.headline}>{signal.headline}</h2>
        <p className={classes.reading}>{signal.reading}</p>
        <Group gap="lg" mt={2}>
          <MaybeLink href={STORY_HREF?.(signal.storyId)}>
            Open the story
          </MaybeLink>
          <MaybeLink href={ASSESSMENT_HREF} quiet>
            Start an assessment
          </MaybeLink>
        </Group>
      </Stack>

      <StepChart
        fromLabel={signal.from}
        height={CHART_HEIGHT}
        label={`Press net sentiment ${formatSigned(pressNet)} against social ${formatSigned(socialNet)}, ${signal.from} to ${signal.to}`}
        series={[
          {
            id: "press",
            values: signal.press,
            tone: "ink",
            endLabel: `Press ${formatSigned(pressNet)}`,
          },
          {
            id: "social",
            values: signal.social,
            tone: "grey",
            endLabel: `Social ${formatSigned(socialNet)}`,
          },
        ]}
        toLabel={signal.to}
        width={CHART_WIDTH}
      />
    </section>
  );
}

/**
 * One glyph per kind of signal, everywhere it appears.
 *
 * `aria-hidden`: the word beside it already names the kind, and the glyph sits
 * inside the region's `aria-labelledby` target — a label of its own would be
 * read twice ("Spike Spike · read first").
 */
function KindGlyph({ kind }: { kind: SignalKind }) {
  const props = {
    "aria-hidden": true,
    className: classes.glyph,
    size: ICON_SIZE,
  };
  switch (kind) {
    case "spike":
      return <LightningIcon {...props} />;
    case "shift":
      return <ArrowsLeftRightIcon {...props} />;
    case "divergence":
      return <ArrowsOutSimpleIcon {...props} />;
    case "quiet":
      return <MoonIcon {...props} />;
  }
}
