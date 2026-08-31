"use client";

import { Box, Group, rem, Text } from "@peppermint/ui";
import { AreaChart } from "@peppermint/ui/charts";
import { ChartLineUpIcon } from "@peppermint/ui/icons";

import { RANGE_LABELS } from "../../dashboard.constants";
import { useChartEntry } from "../../dashboard.hooks";
import { formatCompact, formatCount } from "../../dashboard.utils";
import { BentoTile } from "../bento-tile";

import type { VolumeTileProps } from "./VolumeTile.types";

/**
 * The page's anchor: intake against throughput, over the selected window.
 *
 * It answers the only question that makes the other seven tiles legible — is the
 * office keeping up? Two series rather than one, because a rising intake line is
 * neutral news on its own; the gap between the lines is the story, and it is the
 * gap that the backlog tile below then breaks down by age.
 *
 * It is the page's anchor, and it earns that from size and position — the
 * board's largest tile, top-left, with the largest number on the page. No tint
 * behind it: every tile is the same plain bordered card, so the emphasis comes
 * from what the tile holds rather than from a wash that competes with the chart
 * drawn on top of it (DESIGN.md §1.1 — emphasis is borrowed from what you
 * suppress).
 */
export function VolumeTile({
  className,
  trend,
  range,
  loading = false,
  error = null,
  onRetry,
}: VolumeTileProps) {
  const chartEntry = useChartEntry();

  const totals = trend.reduce(
    (acc, point) => ({
      received: acc.received + point.received,
      resolved: acc.resolved + point.resolved,
    }),
    { received: 0, resolved: 0 },
  );

  return (
    <BentoTile
      className={className}
      empty={trend.length === 0}
      emptyLabel="No grievances recorded in this window."
      error={error}
      hint={RANGE_LABELS[range]}
      icon={<ChartLineUpIcon aria-label="Volume" size={14} />}
      loading={loading}
      onRetry={onRetry}
      title="Intake vs resolution"
    >
      <Group align="flex-end" gap="lg" mb="xs" wrap="nowrap">
        <Box>
          <Text fw={700} fz={30} lh={1}>
            {formatCount(totals.received)}
          </Text>
          <Text c="dimmed" size="xs">
            received
          </Text>
        </Box>
        <Box>
          <Text c="teal" fw={600} fz={20} lh={1.2}>
            {formatCount(totals.resolved)}
          </Text>
          <Text c="dimmed" size="xs">
            resolved
          </Text>
        </Box>
      </Group>

      <Box style={{ flex: 1, minHeight: 0 }}>
        <AreaChart
          // The two areas sweep in left to right rather than fading up, so the
          // series is read the way it is measured — oldest period first. Mantine
          // hard-disables the recharts animation; `areaProps` is spread last, so
          // this is where it comes back.
          areaProps={chartEntry}
          // Linear, not monotone: a smoothed curve invents intake between two
          // periods that were never measured, and the eye reads the invented
          // part as data. The vertices are where the readings actually are.
          curveType="linear"
          data={trend}
          dataKey="period"
          gridAxis="y"
          h="100%"
          series={[
            { name: "received", label: "Received", color: "brand.6" },
            { name: "resolved", label: "Resolved", color: "teal.6" },
          ]}
          strokeWidth={2}
          styles={{ legendItemName: { fontSize: rem(10) } }}
          tickLine="none"
          valueFormatter={formatCompact}
          withDots={false}
          withGradient
          withLegend
          withXAxis
          // Replaces Mantine's tick object wholesale, so its two defaults are
          // restated alongside the smaller size.
          xAxisProps={{
            tick: {
              transform: "translate(0, 10)",
              fontSize: 10,
              fill: "currentColor",
            },
          }}
          withYAxis={false}
        />
      </Box>
    </BentoTile>
  );
}
