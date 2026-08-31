import { getHistoryFeedFixture } from "./history.fixtures";
import type { HistoryFeedEvent } from "./history.types";

/**
 * The History tab's API layer — eight feeds that do not know about each
 * other, read side by side by `history.hooks.ts`.
 *
 * No mock server and no artificial latency, the same choice `workspace.api.ts`
 * makes. Delete `history.fixtures.ts` when these are wired to
 * `createResourceApi`/raw `client.get` calls; this file is its only importer.
 *
 * ## The one rule every function below exists to document
 *
 * **Each feed's sort order is a fact about that endpoint, not a UI choice.**
 * `history.utils.ts` renders a single-source view in exactly the order its
 * function here returns — reversing, or "helpfully" re-sorting, silently lies
 * about which end of the feed is the most recent event. The per-function
 * comment below is normative, not descriptive.
 */

/**
 * `GET /api/v1/complaints/{id}/timeline/`
 *
 * The registry's own lifecycle timeline — draft creation, registration.
 * **Oldest-first.** Bucketed under the "registry" filter alongside
 * `fetchStatusHistory` and `fetchFieldRevisions` — see `selectHistoryFeed` in
 * `history.utils.ts` for how the three are combined without being re-sorted
 * against each other.
 */
export async function fetchTimeline(id: string): Promise<HistoryFeedEvent[]> {
  return getHistoryFeedFixture(id, "timeline");
}

/**
 * `GET /complaints/{id}/status-history/`
 *
 * Every status move, as its own record. **Oldest-first**, same convention as
 * `fetchTimeline`. Also bucketed under "registry".
 */
export async function fetchStatusHistory(
  id: string,
): Promise<HistoryFeedEvent[]> {
  return getHistoryFeedFixture(id, "statusHistory");
}

/**
 * `GET /complaints/{id}/revisions/`
 *
 * Field-level edits — today, only the staff summary (see `workspace.api.ts`'s
 * `updateStaffSummary`). **Newest-first — this is the trap.** Every other feed
 * in this file reads oldest-first; this one and `fetchClassificationRevisions`
 * do not, because a revision list is conventionally "what changed most
 * recently" and the backend returns it that way. Also bucketed under
 * "registry".
 */
export async function fetchFieldRevisions(
  id: string,
): Promise<HistoryFeedEvent[]> {
  return getHistoryFeedFixture(id, "fieldRevisions");
}

/**
 * `GET /classifications/complaints/{id}/revisions/`
 *
 * The classification's own revision history. **Newest-first**, same family
 * and same trap as `fetchFieldRevisions` above.
 */
export async function fetchClassificationRevisions(
  id: string,
): Promise<HistoryFeedEvent[]> {
  return getHistoryFeedFixture(id, "classificationRevisions");
}

/** `GET /duplicates/groups/{id}/events/` — **oldest-first**. */
export async function fetchDuplicateEvents(
  id: string,
): Promise<HistoryFeedEvent[]> {
  return getHistoryFeedFixture(id, "duplicateEvents");
}

/** `GET /communications/complaints/{id}/timeline/` — **oldest-first**. */
export async function fetchCommunicationsTimeline(
  id: string,
): Promise<HistoryFeedEvent[]> {
  return getHistoryFeedFixture(id, "communicationsTimeline");
}

/**
 * `GET /forwarding/complaints/{id}/log/` — **oldest-first**.
 *
 * The one feed that answers two filter chips. A handoff and the notification
 * it triggers to the receiving department are one conversation on the
 * forwarding backend, so they are logged — and arrive — as one interleaved
 * sequence rather than two. `HistoryFeedEvent.source` on each row says which
 * chip it belongs to (`"forwarding"` or `"notifications"`);
 * `selectHistoryFeed` in `history.utils.ts` subsets this array by that field
 * when either chip is chosen, without touching the order.
 */
export async function fetchForwardingLog(
  id: string,
): Promise<HistoryFeedEvent[]> {
  return getHistoryFeedFixture(id, "forwardingLog");
}

/** `GET /attachments/complaints/{id}/attachment-audit/` — **oldest-first**. */
export async function fetchAttachmentAudit(
  id: string,
): Promise<HistoryFeedEvent[]> {
  return getHistoryFeedFixture(id, "attachmentAudit");
}
