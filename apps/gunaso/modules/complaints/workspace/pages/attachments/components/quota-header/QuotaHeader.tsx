"use client";

import { Box, Group, Paper, Progress, Stack, Text } from "@peppermint/ui";

import { formatBytes } from "../../attachments.utils";
import type { QuotaHeaderProps } from "./QuotaHeader.types";

/**
 * How much of the complaint's file budget is spent, and what the live policy
 * allows — read before the picker, per UC-006's flow ("budget shown first").
 *
 * Every number here comes from `usage`/`policy`, both derived from
 * `useAttachmentPolicy` and `useAttachments` in the page. Nothing is
 * hard-coded: a deployment that changes its allowlist or its size limit
 * changes this card without a code change.
 */
export function QuotaHeader({ usage, policy }: QuotaHeaderProps) {
  const percent = Math.min(usage.usedPercent, 100);
  const color = usage.isOverBudget
    ? "red"
    : usage.usedPercent >= 85
      ? "orange"
      : "gray";

  return (
    <Paper withBorder p="md" radius="sm">
      <Stack gap="xs">
        <Group align="flex-start" justify="space-between" wrap="wrap">
          <Text fw={700} size="sm">
            {formatBytes(usage.usedBytes)} of {formatBytes(usage.maxBytes)} used{" "}
            <Text c="dimmed" component="span" fw={400} inherit>
              · {usage.fileCount} of {usage.fileLimit} files
            </Text>
          </Text>
          <Text c="dimmed" size="xs" ta="right">
            Largest single file allowed:{" "}
            {formatBytes(Number(policy.maxFileSizeBytes))} ·{" "}
            {policy.allowedExtensions.join(" ")}
          </Text>
        </Group>

        <Progress color={color} size="sm" value={percent} />

        <Box>
          <Text c="dimmed" size="xs">
            Quarantined files count against this budget. Deleted files do not.
          </Text>
        </Box>
      </Stack>
    </Paper>
  );
}
