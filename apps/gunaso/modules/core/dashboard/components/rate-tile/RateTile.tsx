"use client";

import { Group, RingProgress, Stack, Text } from "@peppermint/ui";
import { CheckCircleIcon } from "@peppermint/ui/icons";

import { CHART_ENTRY } from "../../dashboard.constants";
import { useChartDrawn } from "../../dashboard.hooks";
import { BentoTile } from "../bento-tile";

import type { RateTileProps } from "./RateTile.types";

/** Below this, the office is closing fewer than three in four. */
const CONCERN_THRESHOLD_PCT = 70;

/**
 * The share of the window's grievances that actually reached a resolution.
 *
 * A ring rather than a fourth big number: this is the one figure on the board
 * that is a proportion of a whole, and the ring shows the unresolved remainder
 * in the same glyph — which is the part that costs somebody something.
 *
 * The colour is thresholded, not decorative. Above 70% it is the same teal the
 * resolved series wears everywhere else; below it, orange, and the caption says
 * so in words.
 */
export function RateTile({
  className,
  ratePct,
  loading = false,
  error = null,
  onRetry,
}: RateTileProps) {
  const drawn = useChartDrawn();
  const healthy = ratePct >= CONCERN_THRESHOLD_PCT;
  const color = healthy ? "teal" : "orange";

  return (
    <BentoTile
      className={className}
      error={error}
      icon={<CheckCircleIcon aria-label="Resolution rate" size={14} />}
      loading={loading}
      onRetry={onRetry}
      title="Resolution rate"
      tone={healthy ? "positive" : "warning"}
    >
      <Group gap="sm" wrap="nowrap">
        {/* The arc sweeps up to the rate rather than appearing at it — it
            mounts empty and fills one frame later, and the transition on the
            curve is what makes that a fill instead of a jump. Same beat and
            duration as every other chart on the board. */}
        <RingProgress
          sections={[{ value: drawn ? ratePct : 0, color }]}
          size={72}
          styles={{
            curve: {
              transition: `stroke-dasharray ${CHART_ENTRY.duration}ms ${CHART_ENTRY.easing} ${CHART_ENTRY.begin}ms`,
            },
          }}
          thickness={8}
        />
        <Stack gap={0}>
          <Text c={color} fw={700} fz={24} lh={1}>
            {ratePct.toFixed(1)}%
          </Text>
          <Text c="dimmed" size="xs">
            {healthy ? "on target" : "below 70% target"}
          </Text>
        </Stack>
      </Group>
    </BentoTile>
  );
}
