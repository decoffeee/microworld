"use client";

import Link from "next/link";

import {
  Anchor,
  Button,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
  Title,
} from "@peppermint/ui";
import { WarningIcon } from "@peppermint/ui/icons";

import { FORWARDING_EVENT_STATUS_LABEL } from "../../forwarding.constants";
import type { PreviousHandoffsListProps } from "./previous-handoffs-list.types";

/**
 * "Previous handoffs of this complaint."
 *
 * **The question this answers:** who has this complaint already been given
 * to, and can I go look at any of those conversations? It is a **list** —
 * never a single "forwarded to" field — because UC-010 is explicit that one
 * complaint may be handed to more than one body over its life.
 *
 * Each row links to `/forwarding/{eventId}`, a route built separately; this
 * component only reads `event.id` to build that href, and never assumes what
 * that screen shows.
 *
 * Output contract:
 * - **Loading** — three skeleton rows.
 * - **Request-failed** — inline message plus retry, so a failure here does
 *   not take the draft form below it down with it.
 * - **Empty** — a stated fact ("Nothing has been handed off yet"), not a
 *   blank card — an empty list here is a normal early-life state, not a
 *   missing feature.
 * - **No-results** — N/A, this is not a filtered/searchable view.
 * - **Permission-denied** — N/A, gated above this component.
 * - **Read-only** — every row here already happened; nothing is editable
 *   from this list by design.
 * - **Archived** — N/A, owned by the workspace shell's own 404 handling.
 * - **Conflicting edits** — N/A, this list has no local write.
 */
export function PreviousHandoffsList({
  events,
  isLoading,
  isError,
  onRetry,
}: PreviousHandoffsListProps) {
  return (
    <Paper p="md" radius="sm" withBorder>
      <Title mb={8} order={6}>
        Previous handoffs of this complaint
      </Title>

      {isLoading ? (
        <Stack gap={6}>
          <Skeleton height={28} />
          <Skeleton height={28} />
        </Stack>
      ) : isError ? (
        <Group gap="xs" wrap="nowrap">
          <WarningIcon
            aria-hidden
            color="var(--mantine-color-red-6)"
            size={16}
          />
          <Text c="dimmed" size="sm">
            Couldn&apos;t load the handoff history.
          </Text>
          <Button size="xs" variant="subtle" onClick={onRetry}>
            Try again
          </Button>
        </Group>
      ) : events.length === 0 ? (
        <Text c="dimmed" size="sm">
          Nothing has been handed off yet. The draft below starts the first one.
        </Text>
      ) : (
        <Stack gap={0}>
          {events.map((event) => (
            <Anchor
              key={event.id}
              component={Link}
              href={`/forwarding/${event.id}`}
              underline="never"
              c="inherit"
            >
              <Group
                justify="space-between"
                py={8}
                style={{
                  borderBottom: "1px solid var(--mantine-color-default-border)",
                }}
                wrap="nowrap"
              >
                <Text size="sm">{event.bodyNameEn}</Text>
                <Text c="dimmed" size="xs">
                  {FORWARDING_EVENT_STATUS_LABEL[event.status]}
                  {event.sentAt ? ` · ${event.sentAt.bs}` : ""}
                </Text>
              </Group>
            </Anchor>
          ))}
        </Stack>
      )}

      <Text c="dimmed" mt={8} size="xs">
        A complaint may be handed to more than one body. This is a list, not a
        single &ldquo;forwarded to&rdquo; field.
      </Text>
    </Paper>
  );
}
