/**
 * The merged-history data contract.
 *
 * Typed on the real per-feed serializer shapes (see `.backend/gunaso/backend/*`
 * for `timeline`, `status-history`, `revisions`, `classifications/.../revisions`,
 * `duplicates/.../events`, `communications/.../timeline`, `forwarding/.../log`,
 * `attachments/.../attachment-audit`), camel-cased. When the contract digest
 * lands, run `/sync-api gunaso complaints` and reconcile — only `history.api.ts`
 * moves with it.
 */

/**
 * The seven filterable buckets, matching the wireframe's chip row.
 *
 * This is a *display* grouping, not a 1:1 map onto HTTP endpoints — see the
 * long comment on `HistoryFeeds` in this file and on `selectHistoryFeed` in
 * `history.utils.ts` for how "registry" and "notifications" are assembled from
 * feeds that don't each get their own chip.
 */
export type HistorySource =
  | "registry"
  | "classification"
  | "duplicates"
  | "communications"
  | "attachments"
  | "forwarding"
  | "notifications";

/** The filter chip's value — every source, plus the merged "everything" view. */
export type HistoryFilter = "everything" | HistorySource;

/**
 * One event, already normalized to the shape `AppendOnlyTrail` (by way of
 * `toTrailEntries`) wants.
 *
 * `timestampIso` exists **only** for the "Everything" merge sort in
 * `history.utils.ts` — it is never rendered. `timestamp` is the display string,
 * pre-formatted by the API (see `TrailEntry.timestamp`'s own doc comment for
 * why the component never formats a date itself).
 */
export interface HistoryFeedEvent {
  id: string;
  source: HistorySource;
  timestampIso: string;
  timestamp: string;
  summary: string;
  actor: string;
  /** A reason ("reason: …"), or a before → after diff ("was: … → now: …"). */
  detail?: string;
}

/**
 * The eight raw feeds, kept separate rather than flattened into seven buckets
 * up front.
 *
 * Three of them (`timeline`, `statusHistory`, `fieldRevisions`) all read as
 * "registry" but arrive from three different endpoints with two different
 * native orders — `timeline` and `statusHistory` oldest-first, `fieldRevisions`
 * newest-first (the ordering trap the whole module exists to not get wrong).
 * `forwardingLog` carries both `forwarding` and `notifications` rows,
 * interleaved in one true arrival order, because a handoff and the delivery
 * notification it triggers are one conversation with the receiving department
 * — see the comment on `fetchForwardingLog` in `history.api.ts`. Keeping the
 * raw shape here (rather than pre-bucketing into `HistorySource`) is what lets
 * `selectHistoryFeed` assemble each chip's view without ever re-sorting a feed
 * that already arrived in a meaningful order.
 */
export interface HistoryFeeds {
  timeline: HistoryFeedEvent[];
  statusHistory: HistoryFeedEvent[];
  fieldRevisions: HistoryFeedEvent[];
  classificationRevisions: HistoryFeedEvent[];
  duplicateEvents: HistoryFeedEvent[];
  communicationsTimeline: HistoryFeedEvent[];
  forwardingLog: HistoryFeedEvent[];
  attachmentAudit: HistoryFeedEvent[];
}
