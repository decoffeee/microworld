"use client";

import { Box, Stack, Text } from "@peppermint/ui";

import { formatCount, formatSigned, netOf } from "../../brief.utils";
import { BitSpark } from "../bit-spark";
import { BitSplit } from "../bit-split";
import { Delta } from "../delta";

import board from "../../brief.module.css";
import classes from "./StorySpine.module.css";
import type { StorySpineProps } from "./StorySpine.types";

const SPLIT_WIDTH = 80;
const SPARK_WIDTH = 120;
const SPARK_HEIGHT = 22;

/**
 * The shape of the trail in a word, for the sparkline's accessible name — the
 * one thing the number beside it cannot say.
 */
function trendWord(values: number[]): string {
  const first = values[0];
  const last = values[values.length - 1];
  if (first === undefined || last === undefined || first === last)
    return "flat";
  return last > first ? "rising" : "falling";
}

/**
 * One story in one line: polarity on top, the name in the middle, volume and
 * velocity at the foot.
 *
 * The one place on the board a card is right, because the strip scrolls and a
 * thing that moves needs an edge. The velocity goes red only when it is bad
 * news — more mentions of a net-negative story — so a rising positive story
 * does not look like an alarm.
 */
export function StorySpine({ story }: StorySpineProps) {
  const net = netOf(story.split);
  const negative = story.tone === "negative";

  return (
    <Box className={classes.card} component="article">
      <Stack gap="xs">
        <div className={classes.polarity}>
          <BitSplit split={story.split} width={SPLIT_WIDTH} />
          <span className={[board.mono, classes.net].join(" ")}>
            {formatSigned(net)}
          </span>
        </div>
        <Text className={classes.name} component="h3" fw={500} lh={1.3}>
          {story.name}
        </Text>
      </Stack>

      <Stack gap="xs">
        <BitSpark
          height={SPARK_HEIGHT}
          label={`Mentions over the last 24 hours, ${trendWord(story.spark)}`}
          tone={negative ? "red" : "ink"}
          values={story.spark}
          width={SPARK_WIDTH}
        />
        <div className={classes.foot}>
          <span className={[board.figure, classes.count].join(" ")}>
            {formatCount(story.mentions24h)}
          </span>
          <Delta
            bad={negative && story.velocityPct > 0}
            unit="%"
            value={story.velocityPct}
          />
        </div>
      </Stack>
    </Box>
  );
}
