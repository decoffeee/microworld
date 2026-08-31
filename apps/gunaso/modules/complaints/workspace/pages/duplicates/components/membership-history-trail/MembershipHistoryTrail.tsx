"use client";

import { Group, Skeleton, Stack, Text } from "@peppermint/ui";
import { WarningIcon } from "@peppermint/ui/icons";

import { AppendOnlyTrail, type TrailEntry } from "@/components";

import type { MembershipHistoryTrailProps } from "./MembershipHistoryTrail.types";

/**
 * Table 2 — "Everything that ever happened to this membership".
 *
 * **The question:** what has this group's membership looked like over time —
 * every link, and every unlink, in the order they happened?
 *
 * Sits beside `CurrentMembersTable` on purpose. That table answers "who is
 * linked right now"; this one answers "what changed and when", and it never
 * loses a row the way a current-state table would when a membership ends.
 * Built on the shared `AppendOnlyTrail`, which already refuses an edit or
 * delete affordance by construction — nothing here can grow one either.
 *
 * ## Output contract
 * - **Loading** — skeleton rows.
 * - **Empty** — `AppendOnlyTrail`'s own `emptyLabel`, reached only if a group
 *   somehow has no events at all (never true for a real group, since every
 *   membership starts with a `"linked"` event — kept as a real, reachable
 *   fallback rather than assumed impossible).
 * - **Request-failed** — inline note, no retry wired here (mirrors
 *   `CurrentMembersTable`'s reasoning).
 * - **Permission-denied / Read-only / Archived / Conflicting-edits** — N/A;
 *   this is a read-only historical feed with no per-row action at all.
 */
export function MembershipHistoryTrail({
  events,
  isLoading,
  isError,
}: MembershipHistoryTrailProps) {
  if (isLoading) {
    return (
      <Stack gap="xs">
        <Skeleton height={32} />
        <Skeleton height={32} />
      </Stack>
    );
  }

  if (isError) {
    return (
      <Group c="red" gap={6} wrap="nowrap">
        <WarningIcon aria-label="Failed" size={14} />
        <Text size="sm">Could not load the membership history.</Text>
      </Group>
    );
  }

  const entries: TrailEntry[] = (events ?? []).map((event) => ({
    id: event.id,
    timestamp: event.atLabel,
    summary:
      event.kind === "linked" ? (
        <>
          <Text ff="monospace" span>
            {event.publicId ?? event.complaintId}
          </Text>{" "}
          · {event.title} — linked into the group
        </>
      ) : (
        <>
          <Text ff="monospace" span>
            {event.publicId ?? event.complaintId}
          </Text>{" "}
          · {event.title} — unlinked
        </>
      ),
    detail: event.reason ?? undefined,
    actor: event.actor ?? undefined,
  }));

  return (
    <AppendOnlyTrail
      emptyLabel="Nothing has happened to this group yet."
      entries={entries}
    />
  );
}
