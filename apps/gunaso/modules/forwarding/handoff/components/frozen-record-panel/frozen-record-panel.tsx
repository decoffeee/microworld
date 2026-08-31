"use client";

import { Alert, Paper, SimpleGrid, Stack, Text } from "@peppermint/ui";
import { InfoIcon } from "@peppermint/ui/icons";

import { BsDate } from "@/components";

import type { FrozenRecordPanelProps } from "./frozen-record-panel.types";

/**
 * "What was sent" — the recipients as they stood at the moment of confirm.
 *
 * **The question:** exactly who did the ministry write to, and does that
 * match the directory today?
 *
 * It may not, and that is deliberate: this block never re-reads the
 * directory. If the government body's address changes tomorrow, this record
 * still shows yesterday's — the same address a retry would use, which is why
 * the banner says so plainly rather than leaving it implied.
 */
export function FrozenRecordPanel({ frozen }: FrozenRecordPanelProps) {
  return (
    <Paper withBorder p="lg" radius="sm">
      <Stack gap="md">
        <Text fw={600} size="sm">
          What was sent
        </Text>

        <Alert
          color="gray"
          icon={<InfoIcon aria-hidden size={16} />}
          title="Frozen record"
          variant="light"
        >
          These recipients were resolved when the handoff was confirmed. If the
          directory changes afterwards, this does not — that is deliberate, and
          it is what a retry would use.
        </Alert>

        <SimpleGrid cols={2} spacing="xs" verticalSpacing={6}>
          <Text c="dimmed" size="xs">
            To
          </Text>
          <Text size="sm">{frozen.to || "—"}</Text>

          <Text c="dimmed" size="xs">
            Cc
          </Text>
          <Text size="sm">
            {frozen.cc.length > 0 ? frozen.cc.join(", ") : "—"}
          </Text>

          <Text c="dimmed" size="xs">
            Subject
          </Text>
          <Text size="sm">{frozen.subject}</Text>

          <Text c="dimmed" size="xs">
            Confirmed by
          </Text>
          <Text size="sm">{frozen.confirmedBy}</Text>

          <Text c="dimmed" size="xs">
            Confirmed
          </Text>
          <BsDate ad={frozen.confirmedAt.ad} bs={frozen.confirmedAt.bs} />

          <Text c="dimmed" size="xs">
            Reason
          </Text>
          <Text size="sm">{frozen.reason}</Text>
        </SimpleGrid>
      </Stack>
    </Paper>
  );
}
