"use client";

import Link from "next/link";
import { statusColumn, type DataTableShellColumn } from "@peppermint/admin";
import { Anchor, Stack } from "@peppermint/ui";
import {
  ClockIcon,
  GlobeSimpleIcon,
  PulseIcon,
  StackIcon,
  TrendUpIcon,
} from "@peppermint/ui/icons";

import {
  BitSpark,
  BitSplit,
  Caption,
  Delta,
  Eyebrow,
  Figure,
} from "@/components";
import { formatCount, formatRelative } from "@/lib/format";
import { TONE_LABEL } from "@/modules/core/_shared/labels";

import { STORY_TONES, TONE_OPTIONS } from "./stories.constants";
import type { Story, StoryStatus } from "./stories.types";

import classes from "./stories.module.css";

const SPLIT_WIDTH = 80;
const SPARK_WIDTH = 120;
const SPARK_HEIGHT = 22;

/**
 * The list's decision columns.
 *
 * Derived from the operator's question — *which stories are moving right now,
 * and which needs reading?* — so volume and its direction sit in the middle
 * where the eye lands, and the honesty column sits beside them.
 *
 * **Tone is a word over a mark, never a mark alone.** The split bar is the
 * shape; the word above it is the reading. A row of coloured bars with no words
 * is unreadable in monochrome and to a colour-blind operator, and the tone is
 * the one thing every row is scanned for.
 *
 * **Mentions are never the headline.** `24h` and `Independent` sit next to each
 * other on purpose: one wire story carried fourteen times is fifteen mentions
 * and one story, and a list that showed only the first number would be the
 * incumbent's mistake reproduced.
 */
export function buildStoryColumns(
  watchOptions: { value: string; label: string }[],
): DataTableShellColumn<Story>[] {
  return [
    {
      accessor: "name",
      title: "Story",
      icon: StackIcon,
      render: (story) => (
        <div className={classes.cell}>
          <Anchor
            component={Link}
            fz="xs"
            href={`/stories/${story.id}`}
            lineClamp={2}
          >
            {story.name}
          </Anchor>
          <Eyebrow>{story.watchName}</Eyebrow>
        </div>
      ),
    },
    statusColumn<Story, StoryStatus>({
      accessor: "status",
      tones: STORY_TONES,
      // The tabs own status.
      filterable: false,
      width: 120,
    }),
    {
      accessor: "tone",
      title: "Tone",
      width: 140,
      filter: { type: "select", options: TONE_OPTIONS },
      render: (story) => (
        <Stack gap={4} justify="center" mih={30}>
          <Caption>{TONE_LABEL[story.tone]}</Caption>
          <BitSplit split={story.split} width={SPLIT_WIDTH} />
        </Stack>
      ),
    },
    {
      accessor: "mentions24h",
      title: "24h",
      icon: PulseIcon,
      sortable: true,
      width: 110,
      render: (story) => (
        <div className={classes.cell}>
          <Figure className={classes.figure}>
            {formatCount(story.mentions24h)}
          </Figure>
        </div>
      ),
    },
    {
      accessor: "velocityPct",
      title: "Velocity",
      icon: TrendUpIcon,
      sortable: true,
      width: 120,
      render: (story) => (
        <div className={classes.cell}>
          <Delta
            // Rising is only bad news on a story that is already negative. The
            // same arrow on a positive story stays ink.
            bad={story.tone === "negative" && story.velocityPct > 0}
            unit="%"
            value={story.velocityPct}
          />
        </div>
      ),
    },
    {
      accessor: "spark",
      title: "Trail · 24h",
      width: 150,
      render: (story) => (
        <div className={classes.cell}>
          {/* Decorative: the numbers it draws are already in the two columns
            beside it, so a second reading of them would be noise. */}
          <BitSpark
            height={SPARK_HEIGHT}
            tone={story.tone === "negative" ? "red" : "ink"}
            values={story.spark}
            width={SPARK_WIDTH}
          />
        </div>
      ),
    },
    {
      accessor: "independentItems",
      title: "Independent",
      icon: GlobeSimpleIcon,
      sortable: true,
      width: 140,
      render: (story) => (
        <div className={classes.cell}>
          <Figure className={classes.figure}>
            {formatCount(story.independentItems)}
          </Figure>
          <Caption>of {formatCount(story.items)} items</Caption>
        </div>
      ),
    },
    {
      accessor: "lastSeenAt",
      title: "Last seen",
      icon: ClockIcon,
      sortable: true,
      width: 130,
      render: (story) => (
        <div className={classes.cell}>
          <Caption>{formatRelative(story.lastSeenAt)}</Caption>
        </div>
      ),
    },
    {
      accessor: "watchId",
      title: "Watch",
      // Filter-only: the watch is already the second line of the story column,
      // so a column of its own would print it twice. It exists so the toolbar
      // can offer the filter that the deep link from a watch sets.
      defaultVisible: false,
      filter: { type: "select", options: watchOptions },
    },
  ];
}
