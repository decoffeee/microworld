/**
 * The scanning queue's data contract.
 *
 * No backend contract exists for gunaso yet (`docs/backend/` is empty), so this
 * shape is the frontend's proposal, projected from the shared fixture seed
 * rather than invented — see `scanning-queue.fixtures.ts`. When the real
 * contract arrives, run `/sync-api gunaso scanning-queue` and reconcile this
 * file against it; `scanning-queue.api.ts` is the only other place that has to
 * move.
 *
 * ## Read `isSafe` / `isCertifiedClean`, never `status`
 *
 * A file's usability is a **derived boolean**, not a projection of its raw
 * inspection state. `status` is the human-facing stage name ("awaiting
 * inspection", eventually "clean" / "quarantined" once an administrator has
 * acted); `isSafe` is the one field any consumer may use to decide whether the
 * file can be opened, and `isCertifiedClean` is the only field that may license
 * a "clean" badge. In this queue every row is held, so `isSafe` is always
 * `false` and `isCertifiedClean` is always `false` — but they are typed and
 * populated as real booleans here (not inferred from `status` at the call
 * site) so that `/attachments/{id}` and any other consumer inherit the same
 * rule instead of re-deriving it from a string.
 */

/**
 * The inspection stage, for display only. This queue only ever shows
 * `pending` — nothing here is ever certified or quarantined by an operator,
 * that is an administrator's act on the attachment's own page — but the field
 * is kept a proper union rather than a boolean so the next status this
 * endpoint grows is a compile error here, not a silent fallthrough.
 */
export type ScanState = "pending";

/** One file awaiting an administrator's inspection verdict. */
export interface ScanQueueFile {
  /** The attachment's id — `Open` and the complaint link both key off this. */
  id: string;
  /**
   * The file exactly as it was uploaded, including a Devanagari name. Never
   * transliterated or re-encoded for display — the operator needs to recognise
   * the file the complainant or field officer actually sent.
   */
  originalFilename: string;
  /** The complaint this file was attached to. */
  complaintId: string;
  /** The complaint's dictation-safe public id, e.g. `GN-2083-4KX92MB7QD`. */
  complaintPublicId: string;
  /** Upload date, Gregorian. */
  uploadedAtAd: string;
  /** The same instant in Bikram Sambat. */
  uploadedAtBs: string;
  /**
   * Days waited since upload, kept numeric rather than pre-worded so the
   * column decides "today" vs "N days" once, in one place, rather than the API
   * baking in English.
   */
  waitingDays: number;
  /** Display-only inspection stage — see the module doc comment above. */
  status: ScanState;
  /**
   * Whether the file may be opened right now. Always `false` in this queue —
   * nothing here has cleared inspection yet — but typed and set explicitly
   * rather than assumed, so a consumer reading this field never has to also
   * know the meaning of `status`.
   */
  isSafe: boolean;
  /**
   * Whether a "clean" badge may be shown for this file. Always `false` here.
   * Kept distinct from `isSafe`: a file could, in principle, be released for a
   * limited purpose without yet being certified fully clean — the two
   * questions are not the same, even though this queue answers both the same
   * way today.
   */
  isCertifiedClean: boolean;
  /**
   * File size in bytes.
   *
   * The API sends this as a **string** — DRF serialises large integer /
   * quota-style fields as strings to dodge JS's 53-bit safe-integer ceiling —
   * so it is modelled that way here and parsed at the point of use
   * (`scanning-queue.utils.ts`), never compared to a number as-is.
   */
  sizeBytes: string;
}

/** Query parameters the scan-queue endpoint accepts. */
export interface ScanQueueListParams {
  page: number;
  pageSize: number;
  /** Matches the filename and the complaint's public id only. */
  search: string;
}

export interface ScanQueueListResult {
  rows: ScanQueueFile[];
  total: number;
}
