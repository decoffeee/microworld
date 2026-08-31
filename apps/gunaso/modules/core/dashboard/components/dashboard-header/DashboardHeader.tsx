"use client";

import {
  Button,
  Group,
  SegmentedControl,
  Stack,
  Text,
  Title,
} from "@peppermint/ui";
import { ArrowClockwiseIcon, ClockIcon } from "@peppermint/ui/icons";

import { RANGE_OPTIONS } from "../../dashboard.constants";
import type { DashboardRange } from "../../dashboard.types";
import { formatClock } from "../../dashboard.utils";
import { QuickActionsMenu } from "../quick-actions-menu";

import type { DashboardHeaderProps } from "./DashboardHeader.types";

/**
 * Title, the window the board is computed over, when it was computed, and every
 * action the page offers.
 *
 * Both halves of the Truth obligation sit in one row (DESIGN.md Layer 4): a
 * figure without its time range is unreadable, and a figure without its age
 * invites the operator to act on a stale number. The stamp is an absolute clock
 * rather than "2 minutes ago" — a relative label that does not tick is itself a
 * stale number.
 *
 * This row is also the page's only action region. Everything below it reads;
 * refresh and the quick-actions menu are the two things that do. Keeping levers
 * in one place is what lets the board underneath stay entirely facts (§1.9).
 */
export function DashboardHeader({
  range,
  onRangeChange,
  generatedAt,
  refreshing = false,
  onRefresh,
  queues,
  queuesLoading = false,
}: DashboardHeaderProps) {
  return (
    <Group align="flex-end" gap="md" justify="space-between" wrap="wrap">
      <Stack gap={2}>
        <Title order={1} size="h2">
          Dashboard
        </Title>
        <Text c="dimmed" size="sm">
          Is the office keeping up, and what needs attention right now?
        </Text>
      </Stack>

      <Group gap="sm" wrap="nowrap">
        <Group c="dimmed" gap={4} wrap="nowrap">
          <ClockIcon aria-label="Last updated" size={12} />
          <Text size="xs" style={{ whiteSpace: "nowrap" }}>
            {generatedAt ? `Updated ${formatClock(generatedAt)}` : "Updating…"}
          </Text>
        </Group>

        <Button
          leftSection={<ArrowClockwiseIcon size={14} />}
          loading={refreshing}
          onClick={onRefresh}
          size="compact-sm"
          variant="default"
        >
          Refresh
        </Button>

        <QuickActionsMenu loading={queuesLoading} queues={queues} />

        <SegmentedControl
          aria-label="Time range"
          data={RANGE_OPTIONS}
          onChange={(value) => onRangeChange(value as DashboardRange)}
          size="xs"
          value={range}
        />
      </Group>
    </Group>
  );
}
