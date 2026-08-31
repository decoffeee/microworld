"use client";

import { Box, Group, Text } from "@peppermint/ui";
import { Sparkline } from "@peppermint/ui/charts";
import {
  ArrowDownRightIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
} from "@peppermint/ui/icons";

import { useChartEntry } from "../../dashboard.hooks";
import type { MetricIntent } from "../../dashboard.types";
import {
  formatCount,
  formatDelta,
  toneColor,
  toneForDelta,
} from "../../dashboard.utils";
import { BentoTile } from "../bento-tile";

import type { StatTileProps } from "./StatTile.types";

/**
 * A small tile: one figure, its movement, and the shape that movement made.
 *
 * The sparkline is not decoration — a number without its recent shape can't
 * distinguish "high and falling" from "high and climbing", which is the whole
 * difference between watching a queue and working it.
 *
 * The delta carries an arrow as well as a colour, so the direction survives for
 * an operator who can't separate the teal from the orange (DESIGN.md Layer 4).
 */
export function StatTile({
  title,
  icon,
  className,
  metric,
  intent,
  unit,
  valueTone = "neutral",
  comparisonLabel,
  loading = false,
  error = null,
  onRetry,
}: StatTileProps) {
  const chartEntry = useChartEntry();
  const deltaTone = toneForDelta(metric.deltaPct, intent);
  const deltaLabel = formatDelta(metric.deltaPct);

  return (
    <BentoTile
      className={className}
      error={error}
      hint={unit}
      icon={icon}
      loading={loading}
      onRetry={onRetry}
      title={title}
      tone={valueTone}
    >
      <Text
        c={valueTone === "neutral" ? undefined : toneColor(valueTone)}
        fw={700}
        fz={30}
        lh={1}
      >
        {formatCount(metric.value)}
      </Text>

      <Group gap={4} mt={6} wrap="nowrap">
        <DeltaArrow deltaPct={metric.deltaPct} intent={intent} />
        <Text c={toneColor(deltaTone)} fw={600} size="xs">
          {deltaLabel ?? "No baseline"}
        </Text>
        {comparisonLabel ? (
          <Text c="dimmed" size="xs" truncate>
            {comparisonLabel}
          </Text>
        ) : null}
      </Group>

      <Box mt="auto" pt="xs">
        <Sparkline
          // Draws in with the rest of the board. The trace runs to the right
          // edge as it draws, which is where the delta above it was measured.
          areaProps={chartEntry}
          color={toneColor(deltaTone)}
          curveType="linear"
          data={metric.spark}
          fillOpacity={0.2}
          h={34}
          strokeWidth={1.5}
          w="100%"
        />
      </Box>
    </BentoTile>
  );
}

interface DeltaArrowProps {
  deltaPct: number | null;
  intent: MetricIntent;
}

/** Direction as a glyph, so the delta never depends on colour alone. */
function DeltaArrow({ deltaPct, intent }: DeltaArrowProps) {
  const color = toneColor(toneForDelta(deltaPct, intent));

  if (deltaPct === null || deltaPct === 0) {
    return <ArrowRightIcon aria-label="Unchanged" color={color} size={13} />;
  }

  return deltaPct > 0 ? (
    <ArrowUpRightIcon aria-label="Up" color={color} size={13} />
  ) : (
    <ArrowDownRightIcon aria-label="Down" color={color} size={13} />
  );
}
