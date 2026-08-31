import type { TrailEntry } from "@/components/append-only-trail";

import { SOURCE_LABEL } from "./history.constants";
import type {
  HistoryFeedEvent,
  HistoryFeeds,
  HistoryFilter,
} from "./history.types";

/**
 * The ordering contract for this module, in one place.
 *
 * **The trap this file exists not to fall into:** the eight raw feeds in
 * `HistoryFeeds` do not share one order. `timeline`, `statusHistory`,
 * `duplicateEvents`, `communicationsTimeline`, `forwardingLog` and
 * `attachmentAudit` arrive oldest-first; `fieldRevisions` and
 * `classificationRevisions` arrive newest-first. A generic "just concat and
 * sort" merge would silently flip the two revision feeds into the same
 * direction as the rest, which is indistinguishable from the backend having
 * changed its mind about what "most recent" means.
 *
 * The rule this file follows instead:
 *
 * - **`"everything"`** is the one view allowed to reorder anything, and it
 *   does so by sorting on the real `timestampIso` field — never by trusting
 *   any feed's arrival order, since no single order is common to all eight.
 * - **Every other filter** returns rows from their source feed(s) with no
 *   sort applied at all — see `selectHistoryFeed` below for exactly what
 *   "their source feed(s)" means per chip.
 */

/**
 * The merged "Everything" view: every raw event from every feed, sorted
 * newest-first on `timestampIso`.
 *
 * `Array.prototype.sort` is stable (guaranteed since ES2019), so two events
 * with the same instant keep the relative order they were concatenated in —
 * deterministic, but not meaningful; nothing here claims two simultaneous
 * events from different feeds have a "correct" relative order.
 */
function mergeAllFeeds(feeds: HistoryFeeds): HistoryFeedEvent[] {
  return [
    ...feeds.timeline,
    ...feeds.statusHistory,
    ...feeds.fieldRevisions,
    ...feeds.classificationRevisions,
    ...feeds.duplicateEvents,
    ...feeds.communicationsTimeline,
    ...feeds.forwardingLog,
    ...feeds.attachmentAudit,
  ].sort((a, b) => b.timestampIso.localeCompare(a.timestampIso));
}

/**
 * The events for one filter chip, in the order the page must render them.
 *
 * - `"everything"` → `mergeAllFeeds` (the one sorted view).
 * - `"registry"` → `timeline`, then `statusHistory`, then `fieldRevisions`,
 *   **stacked, not interleaved by time.** Each section keeps its own native
 *   order internally (the first two oldest-first, the third newest-first);
 *   only the section boundaries are fixed. This is still "rendered exactly as
 *   it arrived" for each underlying feed — it is simply three arrivals shown
 *   as one chip rather than one.
 * - `"forwarding"` / `"notifications"` → `forwardingLog` filtered down to the
 *   matching `source`, order untouched. A `.filter()` never reorders, so this
 *   is still the feed's true arrival order, just missing the rows that belong
 *   to the other chip.
 * - Every other chip maps to exactly one feed, returned as-is.
 */
export function selectHistoryFeed(
  feeds: HistoryFeeds,
  filter: HistoryFilter,
): HistoryFeedEvent[] {
  switch (filter) {
    case "everything":
      return mergeAllFeeds(feeds);
    case "registry":
      return [
        ...feeds.timeline,
        ...feeds.statusHistory,
        ...feeds.fieldRevisions,
      ];
    case "classification":
      return feeds.classificationRevisions;
    case "duplicates":
      return feeds.duplicateEvents;
    case "communications":
      return feeds.communicationsTimeline;
    case "attachments":
      return feeds.attachmentAudit;
    case "forwarding":
      return feeds.forwardingLog.filter(
        (event) => event.source === "forwarding",
      );
    case "notifications":
      return feeds.forwardingLog.filter(
        (event) => event.source === "notifications",
      );
  }
}

/**
 * `HistoryFeedEvent[]` → `TrailEntry[]`.
 *
 * A pure reshape — no reordering happens here, so calling this after
 * `selectHistoryFeed` can never undo the ordering contract above. `source` is
 * only carried through when the caller asks (`withChip`): a single-source
 * view already knows what its own rows are, and repeating one chip down the
 * whole page would be noise (see `AppendOnlyTrail`'s own `withSource` doc).
 */
export function toTrailEntries(
  events: HistoryFeedEvent[],
  withChip: boolean,
): TrailEntry[] {
  return events.map((event) => ({
    id: event.id,
    timestamp: event.timestamp,
    source: withChip ? SOURCE_LABEL[event.source] : undefined,
    summary: event.summary,
    actor: event.actor,
    detail: event.detail,
  }));
}
