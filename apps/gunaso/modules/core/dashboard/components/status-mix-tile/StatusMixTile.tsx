"use client";

import { Box, Group, Stack, Text } from "@peppermint/ui";
import { DonutChart } from "@peppermint/ui/charts";
import { ChartDonutIcon } from "@peppermint/ui/icons";

import { STATUS_COLORS } from "../../dashboard.constants";
import { useChartEntry } from "../../dashboard.hooks";
import { formatCount } from "../../dashboard.utils";
import { BentoTile } from "../bento-tile";

import type { StatusMixTileProps } from "./StatusMixTile.types";

/**
 * Where every grievance on the books currently sits.
 *
 * The legend is written out beside the ring rather than left to hover, because a
 * status the operator can only reach with a mouse is a status they will not read
 * — and each row carries its word, its swatch, and its count, so the meaning
 * never rests on colour alone (DESIGN.md Layer 4).
 */
export function StatusMixTile({
  className,
  statusMix,
  total,
  loading = false,
  error = null,
  onRetry,
}: StatusMixTileProps) {
  const chartEntry = useChartEntry();

  const data = statusMix.map((slice) => ({
    name: slice.label,
    value: slice.count,
    color: STATUS_COLORS[slice.status],
  }));

  return (
    <BentoTile
      className={className}
      empty={statusMix.length === 0}
      emptyLabel="No grievances on the books yet."
      error={error}
      hint={`${formatCount(total)} total`}
      icon={<ChartDonutIcon aria-label="Status mix" size={14} />}
      loading={loading}
      onRetry={onRetry}
      title="Status mix"
    >
      <Group align="center" gap="lg" wrap="nowrap">
        <DonutChart
          data={data}
          paddingAngle={2}
          // The ring sweeps round from twelve o'clock rather than appearing
          // whole, which is the one entry that suits a part-of-a-whole figure:
          // the slices accumulate in the order they are listed beside it.
          pieProps={chartEntry}
          size={104}
          strokeWidth={0}
          thickness={16}
          valueFormatter={formatCount}
        />

        <Stack gap={4} style={{ flex: 1, minWidth: 0 }}>
          {statusMix.map((slice) => (
            <Group gap={6} key={slice.status} wrap="nowrap">
              <Box
                bg={STATUS_COLORS[slice.status]}
                h={8}
                style={{ flexShrink: 0 }}
                w={8}
              />
              <Text fz={10} style={{ flex: 1 }} truncate>
                {slice.label}
              </Text>
              <Text fw={600} fz={10}>
                {formatCount(slice.count)}
              </Text>
            </Group>
          ))}
        </Stack>
      </Group>
    </BentoTile>
  );
}
