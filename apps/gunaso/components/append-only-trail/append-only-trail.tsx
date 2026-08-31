"use client";

import { Badge, Group, Stack, Text } from "@peppermint/ui";

import type { AppendOnlyTrailProps } from "./append-only-trail.types";

/**
 * A history, rendered read-only.
 *
 * **The question:** what has happened to this record, and who did it?
 *
 * Used by every trail in the app — the merged complaint history, the duplicate
 * group's event table, the delivery attempts, the file's access log, a
 * classification's revisions.
 *
 * ## Three rules it enforces by having no way to break them
 *
 * 1. **No edit and no delete affordance, anywhere, for anyone.** These feeds are
 *    append-only server-side; a row with a pencil on it would be a promise the
 *    API refuses. There is no `onEdit` prop and there will not be one.
 * 2. **Native order.** Entries render exactly as passed. Timelines and status
 *    history arrive oldest-first; field revisions arrive newest-first. Sorting
 *    here would silently reverse one of them, and "the earliest change" and "the
 *    latest change" are not interchangeable when reading why a record looks
 *    the way it does.
 * 3. **No total.** There is no "showing 12 of 47". An administrator sees rows
 *    that are omitted for staff — not masked, omitted — so any count rendered
 *    here would be authoritative-looking and wrong.
 *
 * The detail line is never clamped. A truncated reason is worse than no reason:
 * it looks complete.
 */
export function AppendOnlyTrail({
  entries,
  emptyLabel,
  withSource = false,
}: AppendOnlyTrailProps) {
  if (entries.length === 0) {
    return (
      <Text c="dimmed" size="sm">
        {emptyLabel}
      </Text>
    );
  }

  return (
    <Stack gap="xs">
      {entries.map((entry) => (
        <Group
          key={entry.id}
          align="flex-start"
          gap="sm"
          wrap="nowrap"
          // A hairline between rows rather than a card each: this is one
          // continuous record, and boxing every entry would make ten events
          // read as ten separate objects.
          style={{
            borderTop: "1px solid var(--mantine-color-default-border)",
            paddingTop: "var(--mantine-spacing-xs)",
          }}
        >
          <Text
            c="dimmed"
            ff="monospace"
            fz={11}
            w={92}
            style={{ flexShrink: 0 }}
          >
            {entry.timestamp}
          </Text>

          {withSource ? (
            <Badge
              color="gray"
              size="xs"
              variant="light"
              w={110}
              style={{ flexShrink: 0 }}
            >
              {entry.source ?? "—"}
            </Badge>
          ) : null}

          <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
            <Text size="sm">{entry.summary}</Text>
            {entry.detail ? (
              <Text c="dimmed" size="xs">
                {entry.detail}
              </Text>
            ) : null}
          </Stack>

          {entry.actor ? (
            <Text c="dimmed" size="xs" style={{ flexShrink: 0 }}>
              {entry.actor}
            </Text>
          ) : null}
        </Group>
      ))}
    </Stack>
  );
}
