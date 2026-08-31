"use client";

import { Badge, Group, Stack, Text } from "@peppermint/ui";

import { AppendOnlyTrail } from "@/components";
import type { TrailEntry } from "@/components";

import type { DeliveryAttempt } from "../../handoff.types";
import type { AttemptsTableProps } from "./attempts-table.types";

const OUTCOME_COPY: Record<
  DeliveryAttempt["outcome"],
  { label: string; color: string }
> = {
  retrying: { label: "Still retrying", color: "yellow" },
  gave_up: { label: "Gave up", color: "red" },
  delivered: { label: "Delivered", color: "green" },
};

/**
 * The delivery attempts, rendered on `AppendOnlyTrail` rather than a
 * hand-rolled table.
 *
 * **The question:** is this still moving, or has it stalled?
 *
 * "Still retrying" and "gave up" carry different colours *and* different
 * words on every row — never colour alone, and never the same badge. Rows
 * render in the trail's native (oldest-first) order, because the worker
 * appends one every attempt and never rewrites an earlier one.
 */
export function AttemptsTable({
  attempts,
  addressRejected,
}: AttemptsTableProps) {
  const entries: TrailEntry[] = attempts.map((attempt) => {
    const outcome = OUTCOME_COPY[attempt.outcome];
    return {
      id: attempt.id,
      timestamp: attempt.when.bs,
      summary: (
        <Group gap={6} wrap="nowrap">
          <Text fw={600} size="sm">
            Attempt {attempt.attemptNumber}
          </Text>
          <Badge color={outcome.color} size="xs" variant="light">
            {outcome.label}
          </Badge>
        </Group>
      ),
      detail: `SMTP ${attempt.smtpCode ?? "—"} — ${attempt.detail}`,
    };
  });

  return (
    <Stack gap="sm">
      <AppendOnlyTrail
        emptyLabel="No attempt yet — the worker has not picked this up."
        entries={entries}
      />
      <Text c="dimmed" size="xs">
        Each attempt adds a row. A retry never rewrites an earlier one.
      </Text>
      {addressRejected ? (
        <Text c="orange" size="xs">
          The address itself was rejected. Retrying will not help — correct the
          directory in the console, then cancel this handoff and draft a new
          one.
        </Text>
      ) : null}
    </Stack>
  );
}
