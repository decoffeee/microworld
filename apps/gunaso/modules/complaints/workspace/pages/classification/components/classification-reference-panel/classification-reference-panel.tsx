"use client";

import Link from "next/link";

import { Anchor, Paper, Stack, Text, Title } from "@peppermint/ui";

import { AppendOnlyTrail } from "@/components";
import type { TrailEntry } from "@/components";

import { FIELD_LABELS } from "../../classification.constants";
import type { ClassificationRevisionEntry } from "../../classification.types";
import type { ClassificationReferencePanelProps } from "./classification-reference-panel.types";

/** How much of the narrative shows before "read the full account →" takes over. */
const NARRATIVE_PREVIEW_LENGTH = 220;

function truncate(text: string): string {
  if (text.length <= NARRATIVE_PREVIEW_LENGTH) return text;
  return `${text.slice(0, NARRATIVE_PREVIEW_LENGTH).trimEnd()}…`;
}

function toTrailEntry(revision: ClassificationRevisionEntry): TrailEntry {
  return {
    id: revision.id,
    timestamp: revision.timestamp,
    summary: `${FIELD_LABELS[revision.field]} changed`,
    detail: revision.reason
      ? `${revision.fromLabel} → ${revision.toLabel} — ${revision.reason}`
      : `${revision.fromLabel} → ${revision.toLabel}`,
    actor: revision.actor,
  };
}

/**
 * The right column — what the form is classifying, and what has already
 * been done to it.
 *
 * Two cards, not one: "what was reported" is read-only context that never
 * changes because of anything on this tab, and "changes to this
 * classification" is this tab's own audit trail. Merging them would blur a
 * fact staff read from one that this screen writes.
 */
export function ClassificationReferencePanel({
  complaintId,
  narrative,
  revisions,
}: ClassificationReferencePanelProps) {
  return (
    <Stack gap="md">
      <Paper p="md" radius="sm" withBorder>
        <Title mb={6} order={6}>
          What was reported
        </Title>
        <Text
          c="dimmed"
          size="sm"
          style={{ lineHeight: 1.55, whiteSpace: "pre-wrap" }}
        >
          {truncate(narrative)}
        </Text>
        <Anchor
          component={Link}
          fz="xs"
          href={`/complaints/${complaintId}`}
          mt="sm"
        >
          read the full account →
        </Anchor>
      </Paper>

      <Paper p="md" radius="sm" withBorder>
        <Title mb={8} order={6}>
          Changes to this classification
        </Title>
        <AppendOnlyTrail
          emptyLabel="Nothing yet — this is the first assignment."
          entries={revisions.map(toTrailEntry)}
        />
      </Paper>
    </Stack>
  );
}
