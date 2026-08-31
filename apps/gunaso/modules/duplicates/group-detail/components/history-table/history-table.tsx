"use client";

import { AppendOnlyTrail } from "@/components";
import type { TrailEntry } from "@/components";

import type { HistoryTableProps } from "./history-table.types";

/**
 * "Everything that ever happened here" — the group's own append-only trail.
 *
 * **The question:** is this screen capable of losing a complaint, or does
 * every departure leave a permanent, readable trace?
 *
 * This is the answer to that question, not a decoration next to the members
 * table above it. A complaint that was unlinked does not vanish from the
 * page — it moves here, with the reason a person gave. That is the entire
 * reason the two tables are kept separate rather than one table with a
 * status column: collapsing them would let "currently linked" and "ever
 * linked" read as the same list, and the whole point is that they are not.
 *
 * Output states:
 * - **empty** — a brand-new group with no events yet is not reachable from
 *   this screen (creation itself is always event #1), but `AppendOnlyTrail`'s
 *   own empty label is passed regardless, defensively.
 * - **loading / request-failed / permission-denied** — N/A here, same as
 *   `MembersTable`; the parent owns the fetch.
 * - **no-results** — N/A; no filter/search on this trail.
 * - **read-only** — always; this trail has no edit or remove affordance for
 *   any role, closed group or not — enforced by `AppendOnlyTrail` itself.
 * - **archived** — a closed group's trail renders exactly the same way, plus
 *   its own `closed` row; nothing about closing changes this table.
 * - **conflicting edits** — N/A; every row is a past event, never editable.
 */
export function HistoryTable({ events }: HistoryTableProps) {
  const entries: TrailEntry[] = events.map((event) => ({
    id: event.id,
    timestamp: event.timestamp,
    summary: event.summary,
    detail: event.detail ?? undefined,
    actor: event.actor ?? undefined,
  }));

  return (
    <AppendOnlyTrail
      emptyLabel="Nothing has happened here yet."
      entries={entries}
    />
  );
}
