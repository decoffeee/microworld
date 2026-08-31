import type { ComplaintStatus } from "@/modules/core/registry";

/**
 * The unclassified queue's data contract.
 *
 * No backend contract exists for gunaso yet (`docs/backend/` is empty), so this
 * shape is the frontend's proposal, projected from the shared fixture seed
 * rather than invented — see `unclassified.fixtures.ts`. When the real contract
 * arrives, run `/sync-api gunaso unclassified` and reconcile this file against
 * it; `unclassified.api.ts` is the only other place that has to move.
 *
 * Deliberately narrow. This queue's whole point is that it never carries the
 * narrative or the complainant — see the module doc comment in
 * `unclassified.tsx` — so this row does not grow a `description`,
 * `staffSummary`, or identity field just because `Complaint` has one. A queue
 * row and a registry row answer different questions.
 */
export interface UnclassifiedComplaint {
  /** Internal row id. Used to build the classification link. */
  id: string;
  /**
   * The dictation-safe public identifier, e.g. `GN-2083-4KX92MB7QD`.
   *
   * Never `null` here — a draft has no public ID, and a draft is not in this
   * queue (it was never registered, so it cannot be "awaiting classification").
   */
  publicId: string;
  title: string;
  /**
   * Present so the row can be recognised in context (e.g. a stray
   * `under_classification` row mid-handoff), but this queue is not a status
   * board — there is no status filter or tab here, only the one question the
   * queue answers.
   */
  status: ComplaintStatus;
  /** Registration date in Bikram Sambat, `YYYY-MM-DD`. Never `null` — see `publicId`. */
  registeredAtBs: string;
  /** The same instant in the Gregorian calendar. */
  registeredAtAd: string;
  /**
   * Days since registration. Drives the "Waiting" column. Kept as a number
   * rather than a pre-formatted string so the column can decide the wording
   * ("today" vs "N days") and, later, an aging threshold without a second
   * round trip.
   */
  ageDays: number;
}

/** Query parameters the unclassified-queue endpoint accepts. */
export interface UnclassifiedListParams {
  page: number;
  pageSize: number;
  /** Matches the public ID and the title only — the same scope as the registry. */
  search: string;
}

export interface UnclassifiedListResult {
  rows: UnclassifiedComplaint[];
  total: number;
}
