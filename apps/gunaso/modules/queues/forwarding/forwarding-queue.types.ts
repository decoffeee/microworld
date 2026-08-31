/**
 * The forwarding queue's data contract.
 *
 * No backend contract exists for gunaso yet (`docs/backend/` is empty), so these
 * shapes are the frontend's proposal, derived from UC-011 (the forwarding-queue
 * screen) and UC-010 (the SMTP handoff it watches) — not a digest of `/sync-api`.
 * When the real contract arrives, run `/sync-api gunaso forwarding-queue` and
 * reconcile this file against it — `forwarding-queue.api.ts` is the only other
 * place that has to move.
 */

/**
 * Where one handoff sits in the SMTP conversation.
 *
 * **`retrying` and `gave_up` are never merged** (UC-011). Retrying is automatic,
 * with increasing gaps, and is usually nothing to act on. Gave up means no
 * further attempt will be made without a human decision — the two read
 * differently everywhere they appear, not just in this column's colour.
 */
export type ForwardingEventState =
  | "queued"
  | "sending"
  | "retrying"
  | "gave_up"
  | "sent"
  | "cancelled"
  | "archived";

/**
 * What kind of failure the last attempt was, when it failed.
 *
 * This is the fact that decides whether "Try again" can possibly help.
 * `address_rejected` means the mail server refused the address itself — a
 * retry re-sends to the same frozen address and cannot succeed until an
 * administrator corrects the directory. `temporary_failure` is a timeout or a
 * transient server error, which is exactly what the automatic backoff exists
 * to ride out.
 */
export type ForwardingOutcomeKind =
  "address_rejected" | "temporary_failure" | "success" | null;

/**
 * One forwarding attempt-cycle: a complaint handed to one government body.
 *
 * `eventId` is the queue/detail identifier — distinct from the complaint's own
 * id, because one complaint can carry more than one handoff over its life (a
 * cancelled-and-redrafted handoff is a second event, not an edit of the first).
 */
export interface ForwardingEvent {
  eventId: string;
  complaintId: string;
  complaintPublicId: string;
  complaintTitle: string;
  /**
   * The recipient body's id at resolution time. Kept for reference only — the
   * event does **not** re-read the body's current record, because the address
   * actually used is frozen (see `destinationNameEn` below).
   */
  destinationBodyId: string;
  /**
   * The government body's English name, **frozen at the moment the handoff was
   * confirmed** — never re-read from the directory. A retry re-sends to this
   * exact resolution, which is why correcting the directory later does not
   * change anything already queued; only a fresh handoff picks up the fix.
   * English only — the Nepali name is the staff-directory's own field, not
   * shown here.
   */
  destinationNameEn: string;
  state: ForwardingEventState;
  /** Attempts made so far, out of `maxAttempts`. */
  attempts: number;
  maxAttempts: number;
  /** The SMTP detail from the most recent attempt, e.g. "connection timed out". */
  lastOutcome: string | null;
  lastOutcomeKind: ForwardingOutcomeKind;
  /** When the event entered the queue. */
  queuedAt: string;
  /** When the most recent attempt was made. `null` before the first attempt. */
  lastAttemptAt: string | null;
  /** When the automatic backoff will try again. `null` unless `state` is `retrying`. */
  nextAttemptAt: string | null;
}

/**
 * The four saved views the queue is read through (UC-011). Sent as a tab-level
 * `filter` — a server parameter, not a client-side narrowing — so the count and
 * pagination the operator sees stay honest. Distinct from the `state` column
 * filter below: a tab groups several states into one working view, and the two
 * never collide because they are different parameter names.
 */
export type ForwardingQueueView =
  "needs_attention" | "in_flight" | "recently_sent" | "archived";

/** Query parameters the forwarding-queue list endpoint accepts. */
export interface ForwardingEventListParams {
  page: number;
  pageSize: number;
  /** Matches the complaint's public ID and title, and the destination name. */
  search: string;
  view?: ForwardingQueueView;
  /** The column filter — a single raw state, distinct from `view`. */
  state?: ForwardingEventState;
}

export interface ForwardingEventListResult {
  rows: ForwardingEvent[];
  total: number;
}
