"use client";

import type { ReactNode } from "react";
import { Box, Button, Card, Group, Stack, Text } from "@peppermint/ui";
import { Sparkline } from "@peppermint/ui/charts";
import {
  ArrowBendUpRightIcon,
  ArrowClockwiseIcon,
  CalendarDotIcon,
  CheckCircleIcon,
  ClockIcon,
  TrayIcon,
  WarningIcon,
  WarningOctagonIcon,
} from "@peppermint/ui/icons";

import { useChartEntry } from "../../dashboard.hooks";
import type { Tone } from "../../dashboard.types";
import {
  formatClock,
  formatCount,
  formatDay,
  toneColor,
} from "../../dashboard.utils";

// The page owns the loading choreography — see `dashboard.module.css`, Motion.
import motion from "../../dashboard.module.css";

import classes from "./TodayStats.module.css";
import type { TodayStatsProps } from "./TodayStats.types";

const ICON_SIZE = 14;

/**
 * The shift so far: what came in, what went out, and what is about to be late.
 *
 * Deliberately four counters and one shape, not a second dashboard. The bento
 * grid to the left already answers "is the operation healthy"; this region only
 * answers "how is *today* going", and every figure it carries resets at midnight.
 *
 * "Breaching before midnight" is the only red on the rail, and it is last on
 * purpose — it is the figure that should stop the eye once the rest has been
 * read (DESIGN.md §1.1).
 *
 * "Today" is this card's own title rather than a heading over the whole rail:
 * the card beside it carries queue depths that do not reset at midnight, so a
 * shared "Today" above both would have been a claim about the wrong data.
 */
export function TodayStats({
  snapshot,
  loading = false,
  error = null,
  onRetry,
}: TodayStatsProps) {
  // Names the branch below so the reveal can key on it — React reuses the
  // element otherwise and the card would swap from placeholder to figures in a
  // single frame, out of step with the board beside it.
  const state = loading ? "loading" : snapshot && !error ? "ready" : "failed";

  return (
    <Card
      className={motion.reveal}
      component="section"
      padding="md"
      radius="md"
      withBorder
    >
      <Group gap="xs" justify="space-between" mb="sm" wrap="nowrap">
        <Group gap={6} wrap="nowrap">
          <CalendarDotIcon aria-label="Today" size={ICON_SIZE} />
          <Text fw={600} size="xs">
            Today
          </Text>
          {snapshot ? (
            <Text c="dimmed" lh={1.2} size="xs" truncate>
              {formatDay(snapshot.date)}
            </Text>
          ) : null}
        </Group>

        {snapshot ? (
          <Group c="dimmed" gap={4} wrap="nowrap">
            <ClockIcon aria-label="Last updated" size={12} />
            <Text size="xs" style={{ whiteSpace: "nowrap" }}>
              {formatClock(snapshot.generatedAt)}
            </Text>
          </Group>
        ) : null}
      </Group>

      <Box className={motion.reveal} key={state}>
        <TodayStatsBody
          error={error}
          loading={loading}
          onRetry={onRetry}
          snapshot={snapshot}
        />
      </Box>
    </Card>
  );
}

function TodayStatsBody({
  snapshot,
  loading,
  error,
  onRetry,
}: TodayStatsProps) {
  // Before the branches, not inside one — the entry props are the same in every
  // state, and a hook after an early return is not a hook.
  const chartEntry = useChartEntry();

  if (loading) {
    return (
      // Two counter rows and the sparkline beneath — the shape of what is
      // coming, filling top to bottom rather than pulsing all at once.
      <Stack className={motion.stack} gap="sm">
        <Box className={motion.shimmer} h={54} />
        <Box className={motion.shimmer} h={54} />
        <Box className={motion.shimmer} h={34} />
      </Stack>
    );
  }

  if (error || !snapshot) {
    return (
      <Stack align="flex-start" gap={6}>
        <Group c="red" gap={6} wrap="nowrap">
          <WarningIcon aria-label="Failed" size={ICON_SIZE} />
          <Text size="xs">Couldn&apos;t load today&apos;s figures.</Text>
        </Group>
        {onRetry ? (
          <Button
            leftSection={<ArrowClockwiseIcon size={12} />}
            onClick={onRetry}
            size="compact-xs"
            variant="subtle"
          >
            Try again
          </Button>
        ) : null}
      </Stack>
    );
  }

  const hasIntake = snapshot.hourly.some((value) => value > 0);

  return (
    <>
      <Box className={classes.counters}>
        <TodayCounter
          icon={<TrayIcon aria-label="Received" size={ICON_SIZE} />}
          label="Received"
          value={snapshot.received}
        />
        <TodayCounter
          icon={<CheckCircleIcon aria-label="Resolved" size={ICON_SIZE} />}
          label="Resolved"
          tone="positive"
          value={snapshot.resolved}
        />
        <TodayCounter
          icon={
            <ArrowBendUpRightIcon aria-label="Forwarded" size={ICON_SIZE} />
          }
          label="Forwarded"
          value={snapshot.forwarded}
        />
        <TodayCounter
          icon={<WarningOctagonIcon aria-label="Breaching" size={ICON_SIZE} />}
          label="Breaching by midnight"
          tone={snapshot.breaching > 0 ? "critical" : "neutral"}
          value={snapshot.breaching}
        />
      </Box>

      <Text c="dimmed" mt="md" size="xs">
        Intake by hour
      </Text>
      {hasIntake ? (
        <Sparkline
          // Hour zero to now, drawn in that order — the trace arriving at the
          // right edge is the point of the chart.
          areaProps={chartEntry}
          color="brand.6"
          curveType="linear"
          data={snapshot.hourly}
          fillOpacity={0.2}
          h={40}
          mt={4}
          strokeWidth={1.5}
          w="100%"
        />
      ) : (
        <Text c="dimmed" mt={4} size="xs">
          Nothing received yet today.
        </Text>
      )}
    </>
  );
}

interface TodayCounterProps {
  icon: ReactNode;
  label: string;
  value: number;
  tone?: Tone;
}

/** One figure. Icon and word carry the meaning; colour only ever confirms it. */
function TodayCounter({
  icon,
  label,
  value,
  tone = "neutral",
}: TodayCounterProps) {
  return (
    <Box>
      <Group c={toneColor(tone)} gap={4} wrap="nowrap">
        {icon}
        <Text c="dimmed" lh={1.2} size="xs" truncate>
          {label}
        </Text>
      </Group>
      <Text
        c={tone === "neutral" ? undefined : toneColor(tone)}
        fw={700}
        fz={22}
        lh={1.2}
        mt={2}
      >
        {formatCount(value)}
      </Text>
    </Box>
  );
}
