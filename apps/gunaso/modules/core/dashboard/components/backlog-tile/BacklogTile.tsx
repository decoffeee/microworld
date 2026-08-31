"use client";

import { Box, Group, Text, Tooltip } from "@peppermint/ui";
import { HourglassMediumIcon } from "@peppermint/ui/icons";

import { formatCount, toneColor } from "../../dashboard.utils";
import { BentoTile } from "../bento-tile";

// The page owns the chart-entry beat — see `dashboard.module.css`, Motion.
import motion from "../../dashboard.module.css";

import classes from "./BacklogTile.module.css";
import type { BacklogTileProps } from "./BacklogTile.types";

/**
 * How long the open grievances have been open.
 *
 * The open count on its own says nothing about whether anyone is being failed —
 * 1,240 open with a young tail is a busy office, the same 1,240 with a fat
 * over-30-days segment is a service failure. This tile is what makes the "Open
 * now" figure above it readable, which is why it sits directly beneath it.
 *
 * Age runs left-to-right, cool to hot, so the shape reads before the labels do;
 * every segment still names itself and its count underneath.
 */
export function BacklogTile({
  className,
  buckets,
  loading = false,
  error = null,
  onRetry,
}: BacklogTileProps) {
  const total = buckets.reduce((sum, bucket) => sum + bucket.count, 0);

  return (
    <BentoTile
      className={className}
      empty={total === 0}
      emptyLabel="Nothing waiting — the backlog is clear."
      error={error}
      hint={`${formatCount(total)} open`}
      icon={<HourglassMediumIcon aria-label="Backlog age" size={14} />}
      loading={loading}
      onRetry={onRetry}
      title="Backlog age"
    >
      {/* The track wipes as one bar, not segment by segment: the segments are
          shares of a single length, and revealing them individually would read
          as five figures arriving rather than one being divided up. It wipes
          left to right, which is the direction age runs. */}
      <Box className={[classes.track, motion.draw].join(" ")}>
        {buckets.map((bucket) => (
          <Tooltip
            key={bucket.key}
            label={`${bucket.label}: ${formatCount(bucket.count)}`}
            withArrow
          >
            <Box
              bg={toneColor(bucket.tone)}
              className={classes.segment}
              style={{ flexGrow: bucket.count }}
            />
          </Tooltip>
        ))}
      </Box>

      <Group gap="md" mt="sm" wrap="wrap">
        {buckets.map((bucket) => (
          <Group gap={6} key={bucket.key} wrap="nowrap">
            <Box
              bg={toneColor(bucket.tone)}
              h={8}
              style={{ flexShrink: 0 }}
              w={8}
            />
            <Text c="dimmed" fz={10}>
              {bucket.label}
            </Text>
            <Text fw={600} fz={10}>
              {formatCount(bucket.count)}
            </Text>
          </Group>
        ))}
      </Group>
    </BentoTile>
  );
}
