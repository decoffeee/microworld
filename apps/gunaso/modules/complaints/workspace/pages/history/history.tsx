"use client";

import { useParams } from "next/navigation";
import { useMemo, useState } from "react";

import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
} from "@peppermint/ui";
import { WarningIcon } from "@peppermint/ui/icons";

import { AppendOnlyTrail } from "@/components/append-only-trail";

import { HISTORY_FILTERS } from "./history.constants";
import { useHistoryFeeds } from "./history.hooks";
import type { HistoryFilter } from "./history.types";
import { selectHistoryFeed, toTrailEntries } from "./history.utils";

/**
 * The History tab — one merged, read-only chronology of everything recorded
 * against this complaint.
 *
 * **The question:** what happened to this complaint, in what order, and who
 * did it — read from whichever angle (one feed, or all of them) the operator
 * needs right now.
 *
 * ## This is the operational history, not an audit log
 *
 * The distinction matters because the two make opposite promises. An audit
 * log promises completeness: every write, guaranteed present, so a gap means
 * something was deleted or hidden. This page makes no such promise — an
 * administrator legitimately sees rows a staff account never receives (never
 * masked, **omitted**, by the server, before this page ever runs), so a gap
 * in a staff account's view is normal and expected, not evidence of anything.
 * Reading this page as an audit trail — "there's no row for X, so X never
 * happened" — draws a wrong conclusion from a feed that was designed to be
 * incomplete for some readers. That is also exactly why there is no total
 * count anywhere near this page (`AppendOnlyTrail` refuses to render one) and
 * no sequence numbers on the rows: a numbered gap is what would make an
 * expected omission look like a discovered irregularity.
 *
 * ## Read-only, entirely
 *
 * This tab has no write path at all — no edit, no delete, no "add a note",
 * for any role. `AppendOnlyTrail` enforces this structurally (no `onEdit`
 * prop exists on it to wire up), and this component adds nothing on top that
 * could reintroduce one.
 *
 * ## Output-state contract
 *
 * - **loading** — header skeleton + a chip-row skeleton, while the eight
 *   feeds are still in flight.
 * - **empty** — every feed came back empty: "This complaint has no recorded
 *   history yet." A `draft` complaint legitimately has none.
 * - **no-results** — a *specific* source filter matched nothing, while other
 *   feeds are non-empty: different copy from empty, because "Duplicates has
 *   no events" and "nothing has ever happened to this complaint" are
 *   different facts and a reader filtering by source needs to know which one
 *   is true.
 * - **request-failed** — a retry action; the eight feeds are fetched
 *   together, so a partial failure is still surfaced as one failed load
 *   rather than seven correct feeds and one silently missing.
 * - **permission-denied** — N/A as a client-handled error state. The
 *   administrator/staff difference is rows the server never sends, not a 403
 *   this page must catch; there is nothing to branch on client-side.
 * - **read-only** — the tab's whole mode; see above.
 * - **archived** — N/A. A closed or reopened complaint's history reads
 *   exactly the same as an open one's; nothing here changes with lifecycle
 *   state.
 * - **conflicting-edits** — N/A. There is no edit surface for two operators
 *   to collide on.
 */
export function WorkspaceHistory() {
  const { id } = useParams<{ id: string }>();
  const [filter, setFilter] = useState<HistoryFilter>("everything");
  const { data: feeds, isLoading, isError, refetch } = useHistoryFeeds(id);

  const hasAnyHistory = useMemo(
    () =>
      feeds ? Object.values(feeds).some((events) => events.length > 0) : false,
    [feeds],
  );

  if (isLoading) {
    return (
      <Paper p="md" radius="sm" withBorder>
        <Stack gap="md">
          <Group gap={6}>
            {HISTORY_FILTERS.map((f) => (
              <Skeleton
                key={f.value}
                height={24}
                radius="xl"
                width={f.label.length * 8 + 24}
              />
            ))}
          </Group>
          <Divider />
          <Stack gap="xs">
            <Skeleton height={40} />
            <Skeleton height={40} />
            <Skeleton height={40} />
          </Stack>
        </Stack>
      </Paper>
    );
  }

  // The failure state stays a bare `Alert` rather than an alert inside a card:
  // an alert is already a contained, bordered surface, and boxing it makes the
  // retry read as one more thing on the page instead of the only thing on it.
  if (isError || !feeds) {
    return (
      <Alert
        color="red"
        icon={<WarningIcon size={16} />}
        title="Could not load the history"
        variant="light"
      >
        <Stack gap="sm">
          <Text size="sm">
            One or more of the history feeds did not respond. Nothing on the
            record has been lost — try again.
          </Text>
          <Button onClick={() => void refetch()} size="xs">
            Try again
          </Button>
        </Stack>
      </Alert>
    );
  }

  const selectedFilter = HISTORY_FILTERS.find((f) => f.value === filter);
  const entries = toTrailEntries(
    selectHistoryFeed(feeds, filter),
    // Only the merged view repeats a chip per row — a single-source filter
    // already told the reader what every row is by choosing it.
    filter === "everything",
  );

  return (
    // One card, the same shape the other tabs' working surfaces use. The
    // filters and the trail they filter are one thing, and a rule between them
    // says so without a second border (DESIGN.md §1.2).
    <Paper p="md" radius="sm" withBorder>
      <Stack gap="md">
        <Chip.Group<false, HistoryFilter> value={filter} onChange={setFilter}>
          <Group gap={6}>
            {HISTORY_FILTERS.map((f) => (
              <Chip key={f.value} size="xs" value={f.value} variant="light">
                {f.label}
              </Chip>
            ))}
          </Group>
        </Chip.Group>

        <Divider />

        <Box>
          <AppendOnlyTrail
            entries={entries}
            emptyLabel={
              !hasAnyHistory
                ? "This complaint has no recorded history yet."
                : `No ${selectedFilter?.label.toLowerCase() ?? "matching"} events in this complaint's history.`
            }
            withSource={filter === "everything"}
          />
        </Box>
      </Stack>
    </Paper>
  );
}
