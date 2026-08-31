/**
 * The notification queue's data contract.
 *
 * No backend contract exists for gunaso yet (`docs/backend/` is empty), so
 * these shapes are the frontend's proposal, projected from the shared fixture
 * seed rather than invented — see `notification-queue.fixtures.ts`. When the
 * real contract arrives, run `/sync-api gunaso notifications` and reconcile
 * this file against it; `notification-queue.api.ts` is the only other place
 * that has to move.
 *
 * UC-012 is the source for the two rules that shape this file:
 *
 * - **Nothing sends itself.** Every row here exists because a person asked for
 *   it — a registered complaint produces no acknowledgement on its own, and a
 *   published response notifies nobody by itself. There is no automatic
 *   trigger anywhere in this type, and there must never be one.
 * - **There is no SMS gateway in this release.** An `sms` request is accepted,
 *   queued, and then fails on its very first attempt — see
 *   `NotificationState["sms_not_implemented"]` below for why that is its own
 *   state and not a generic `permanent_failure`.
 */

/** The two channels a notification can be requested on. */
export type NotificationChannel = "email" | "sms";

/**
 * Why a message was sent, in the operator's own words.
 *
 * These are the only four requests this release can make (UC-012). Each is a
 * deliberate, person-initiated act — see the module doc comment in
 * `notification-queue.tsx` for why that matters enough to say out loud on the
 * page itself.
 */
export type NotificationPurpose =
  | "public_response_available"
  | "public_status_change"
  | "registration_acknowledgement"
  | "tracking_instructions";

/**
 * The delivery lifecycle.
 *
 * `sms_not_implemented` is a distinct terminal state, not a flavour of
 * `permanent_failure`. A generic permanent failure means the gateway tried and
 * a mail server refused, bounced, or timed out after retries — a fact worth
 * investigating, because it usually means a real address or domain problem.
 * `sms_not_implemented` means the office asked for something this release
 * cannot do at all: there is no SMS gateway configured, so the request fails
 * on its first attempt, deterministically, for every SMS request that will
 * ever be made until a gateway exists. Collapsing the two into one status
 * would make a known, permanent product gap look like an intermittent fault
 * an operator should chase — which is exactly the reading UC-012 rules out.
 */
export type NotificationState =
  | "queued"
  | "sending"
  | "sent"
  | "retrying"
  | "permanent_failure"
  | "sms_not_implemented";

/**
 * One row of the notification queue.
 *
 * `to` is never the real address or number — see `notification-queue.utils.ts`
 * for the masking rule and why the domain (email) and last four digits
 * (phone) survive it. This list has no path to the unmasked value: revealing
 * it is an administrator action taken deliberately elsewhere, never something
 * this table loads as a side effect of rendering a row.
 */
export interface NotificationEvent {
  id: string;
  /** Internal complaint id — what the Complaint column links to. */
  complaintId: string;
  /** The dictation-safe public identifier, e.g. `GN-2083-4KX92MB7QD`. */
  complaintPublicId: string;
  purpose: NotificationPurpose;
  channel: NotificationChannel;
  /** Masked at the source. Domain (email) / last four digits (phone) survive. */
  to: string;
  state: NotificationState;
  /**
   * ISO 8601 instant the request was made. Rendered relative ("12 min ago") in
   * the When column — this is a live queue an operator is watching in real
   * time, not a record being cross-referenced against a filed date, which is
   * the distinction that makes a relative label the right one here and a
   * `dateColumn` (BS-leading, absolute) the wrong one.
   */
  requestedAt: string;
}

/** Query parameters the notification-events endpoint accepts. */
export interface NotificationEventListParams {
  page: number;
  pageSize: number;
  /** Matches the complaint's public ID only — see `SEARCH_SCOPE_LABEL`. */
  search: string;
  state?: NotificationState;
}

export interface NotificationEventListResult {
  rows: NotificationEvent[];
  total: number;
}

/**
 * The three-tile summary. A separate read from the event list — see
 * `notification-queue.hooks.ts` — because it answers "how is the queue doing
 * right now" over a window the paged event list does not itself define
 * (`sentThisWeek` counts a week's worth of history the page never fetches all
 * of).
 */
export interface NotificationQueueSummary {
  /** How many requests are waiting to be attempted. Zero is a calm number. */
  queuedCount: number;
  /**
   * Minutes the longest-waiting queued item has been waiting. `null` when
   * `queuedCount` is 0 — there is nothing to measure, and a `0` here would
   * read as "waiting zero minutes" rather than "nothing is waiting".
   */
  oldestWaitingMinutes: number | null;
  /** Accepted by a mail server in the last 7 days. Not a read receipt. */
  sentThisWeek: number;
  /**
   * Reached `permanent_failure` in the last 7 days. Deliberately **excludes**
   * `sms_not_implemented` — that state is not an anomaly to investigate, it is
   * the fixed, known outcome of every SMS request this release will ever
   * receive, and folding it into "failed" would make the count look like it
   * is trending toward an incident instead of describing a gap the product
   * already knows about.
   */
  failedThisWeek: number;
}
