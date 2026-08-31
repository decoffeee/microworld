"use client";

import type { ReactNode } from "react";

import { Badge, Divider, Group, Paper, Stack, Text } from "@peppermint/ui";

import type { RenderedMessagePanelProps } from "./rendered-message-panel.types";

/**
 * The message exactly as it will leave, or exactly as it left.
 *
 * **The question:** what is the ministry about to say, to whom, and in whose
 * name?
 *
 * Two labelled states share this one layout on purpose — a live projection
 * (`isFrozen: false`) before confirm, and a frozen historical copy afterward
 * — because the wireframe is explicit that the preview does not swap to a
 * different screen at the confirm boundary, only to a different label on the
 * same one. A `Badge` names which one this is; the fields never change shape.
 */
export function RenderedMessagePanel({ message }: RenderedMessagePanelProps) {
  return (
    <Paper withBorder p="lg" radius="sm">
      <Stack gap="md">
        <Group justify="space-between" wrap="nowrap">
          <Text fw={600} size="sm">
            Message
          </Text>
          <Badge color={message.isFrozen ? "gray" : "blue"} variant="light">
            {message.isFrozen ? "Frozen — history" : "Live projection"}
          </Badge>
        </Group>

        <Stack gap={6}>
          <FieldRow label="From">
            <Text size="sm">{message.from}</Text>
            <Text c="dimmed" size="xs">
              One sender per deployment; it cannot be chosen here.
            </Text>
          </FieldRow>
          <FieldRow label="To">
            <Text size="sm">{message.to || "—"}</Text>
          </FieldRow>
          <FieldRow label="Cc">
            <Text size="sm">
              {message.cc.length > 0 ? message.cc.join(", ") : "—"}
            </Text>
          </FieldRow>
          <FieldRow label="Subject">
            <Text size="sm">{message.subject}</Text>
          </FieldRow>
        </Stack>

        <Divider />

        <Text size="sm" style={{ whiteSpace: "pre-line" }}>
          {message.body}
        </Text>

        <Divider />

        <Text c="dimmed" fs="italic" size="xs">
          {message.disclaimer}
        </Text>
      </Stack>
    </Paper>
  );
}

function FieldRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Group align="flex-start" gap="sm" wrap="nowrap">
      <Text
        c="dimmed"
        size="xs"
        w={64}
        style={{ flexShrink: 0, paddingTop: 2 }}
      >
        {label}
      </Text>
      <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
        {children}
      </Stack>
    </Group>
  );
}
