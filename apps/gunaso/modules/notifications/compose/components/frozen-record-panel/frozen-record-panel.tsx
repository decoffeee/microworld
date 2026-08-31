"use client";

import { Alert, Box, SimpleGrid, Stack, Text } from "@peppermint/ui";
import { InfoIcon } from "@peppermint/ui/icons";

import type { FrozenRecordPanelProps } from "./frozen-record-panel.types";

/**
 * "What was sent" — the same shape as the handoff detail's own frozen-record
 * panel (`modules/forwarding/handoff/components/frozen-record-panel`), applied
 * to a notification instead of a handoff.
 *
 * **The question:** exactly who did this go to, and in what words — and does
 * that match what the template or the directory says today?
 *
 * It may not, and that is deliberate. **These recipients and these words were
 * fixed when it was queued.** Nothing here re-reads the current template or the
 * current complaint; if either changes afterwards, this record does not — and a
 * retry re-sends exactly this.
 */
export function FrozenRecordPanel({ event }: FrozenRecordPanelProps) {
  const to = event.recipients.filter((r) => r.kind === "to");
  const cc = event.recipients.filter((r) => r.kind === "cc");

  return (
    <Stack gap="md">
      <Alert
        color="gray"
        icon={<InfoIcon aria-hidden size={16} />}
        title="Frozen record"
        variant="light"
      >
        These recipients and these words were fixed when this was queued.
        Editing the template, or the complaint, afterwards changes nothing here
        — and a retry sends exactly this.
      </Alert>

      <SimpleGrid cols={2} spacing="xs" verticalSpacing={6}>
        <Text c="dimmed" size="xs">
          To
        </Text>
        <Text size="sm">
          {to.length > 0 ? to.map((r) => r.address).join(", ") : "—"}
        </Text>

        <Text c="dimmed" size="xs">
          Cc
        </Text>
        <Text size="sm">
          {cc.length > 0 ? cc.map((r) => r.address).join(", ") : "—"}
        </Text>

        <Text c="dimmed" size="xs">
          Subject
        </Text>
        <Text size="sm">{event.subject}</Text>

        <Text c="dimmed" size="xs">
          Requested by
        </Text>
        <Text size="sm">{event.requestedBy}</Text>
      </SimpleGrid>

      <Box
        p="sm"
        style={{
          background: "var(--mantine-color-gray-0)",
          border: "1px solid var(--mantine-color-default-border)",
          borderRadius: "var(--mantine-radius-sm)",
        }}
      >
        <Text size="sm" style={{ whiteSpace: "pre-wrap" }}>
          {event.body}
        </Text>
      </Box>
    </Stack>
  );
}
