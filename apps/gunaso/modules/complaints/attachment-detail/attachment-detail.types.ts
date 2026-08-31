/**
 * The attachment detail page's data contract.
 *
 * Modelled on `GET /api/v1/attachments/attachments/{id}/` (the core record) and
 * three companion endpoints the page reads alongside it — `/integrity/`,
 * `/access-events/` and the complaint-scoped `/attachment-usage/`. When the
 * contract digest lands for this domain, run `/sync-api gunaso attachments` and
 * reconcile — only `attachment-detail.api.ts` moves with it.
 *
 * ## Why safety is four fields, not one
 *
 * "Certified clean" and "usable" are two different questions, and a file an
 * administrator releases over an infected verdict answers *yes* to the second
 * and *no* to the first. If this page collapsed that into one `isSafe` flag,
 * a released-over-infected file would either render a green "clean" badge (a
 * lie about what the scanner found) or block a download the administrator
 * explicitly authorised (undoing their decision). Both are wrong, so the
 * record carries the two questions as two fields, and two more
 * (`isPreviewable` / `isDownloadable`) for what the two combine to permit —
 * see `attachment-detail.utils.ts` for how the UI reads them apart.
 */

/**
 * What the (absent) scanner or an administrator recorded.
 *
 * There is no malware scanner configured in this deployment — nothing here
 * clears itself. `"pending"` is the only state a file can reach on its own;
 * every other value is the record of a person's decision.
 */
export type ScanVerdict =
  "pending" | "clean" | "infected" | "released_over_infected";

/** The attachment, as `GET .../attachments/{id}/` returns it. */
export interface AttachmentRecord {
  id: string;
  complaintId: string;
  /** `null` for a draft complaint's attachment — 404 territory for a public link. */
  complaintPublicId: string | null;
  filename: string;
  /**
   * The file's size, in bytes — **as a string**. DRF renders large integers as
   * strings by default so a 64-bit byte count survives a JS client without
   * losing precision; treating it as a number without parsing first risks a
   * silent `NaN` the first time a file crosses `Number.MAX_SAFE_INTEGER`
   * territory, or a string-vs-number comparison that is always false. Always
   * go through `parseByteSize` in `attachment-detail.utils.ts`.
   */
  sizeBytes: string;
  /** Already formatted by the API, e.g. `"today, 11:04"`. */
  uploadedAtLabel: string;
  uploadedBy: string;

  /**
   * Deleting is an administrator action. It is permanent in the sense that
   * there is no restore — but the bytes are kept. Never render copy implying
   * the file is destroyed; `isArchived` hides it from normal use, nothing more.
   */
  isArchived: boolean;
  archivedAtLabel: string | null;
  archivedBy: string | null;

  /**
   * Whether an inspection verdict certified this exact upload clean. **Never**
   * true for a file released over an infected verdict — that file's evidence
   * still says infected; only its usability changed.
   */
  isCertifiedClean: boolean;
  /**
   * Whether the file may be opened, downloaded, or attached to a handoff right
   * now. False while held (`scanVerdict === "pending"`) or archived. An
   * administrator can set this true over an infected verdict — that is the
   * whole reason the field exists separately from `isCertifiedClean`.
   */
  isSafe: boolean;
  /** Bound to the Preview action and the viewer region only. */
  isPreviewable: boolean;
  /** Bound to the Download action only. */
  isDownloadable: boolean;
}

/** The safety block, as `GET .../attachments/{id}/integrity/` returns it. */
export interface AttachmentIntegrity {
  scanVerdict: ScanVerdict;
  /** Read from the bytes on upload. Authoritative. */
  detectedType: string;
  /**
   * The uploader's claim (e.g. their browser's `Content-Type` guess), kept as
   * evidence only. Never render this as though it were authoritative — a
   * mismatch against `detectedType` is itself a fact worth seeing, not an
   * error to reconcile.
   */
  declaredType: string;
  /** Full hex digest. Truncate for display with `formatChecksum`. */
  checksum: string;
  /** Why a non-"clean" verdict is usable, or null. Shown next to the badge. */
  verdictNote: string | null;
}

/** One row of "who has touched this file". Append-only; see `AppendOnlyTrail`. */
export type AccessEventKind =
  | "upload"
  | "link_created"
  | "quarantine_opened"
  | "preview"
  | "preview_failed"
  | "download"
  | "download_failed"
  | "released_over_infected"
  | "archived";

export interface AccessEvent {
  id: string;
  /** Already formatted, e.g. `"11:04"`. */
  whenLabel: string;
  event: AccessEventKind;
  by: string;
  detail: string;
}

/** One complaint this file is also linked to. */
export interface UsageReference {
  complaintId: string;
  complaintPublicId: string | null;
  label: string;
}

/**
 * `GET /attachments/complaints/{id}/attachment-usage/` is keyed by
 * **complaint**, not by attachment — it answers "for every file on this
 * complaint, where else does it appear?" in one call. The page filters the
 * response down to this one attachment's entry client-side; see
 * `useAttachmentUsage` in `attachment-detail.hooks.ts`.
 */
export interface AttachmentUsageEntry {
  attachmentId: string;
  usedInComplaints: UsageReference[];
}

export type AccessTokenPurpose = "preview" | "download";

/**
 * A minted access token, from `POST .../access-token/`.
 *
 * The two purposes do not behave alike:
 *
 * - **preview** — reusable for 120 seconds and permits range requests, so a
 *   PDF viewer can re-request byte ranges while the operator scrolls.
 * - **download** — **single-use**. An aborted transfer spends it exactly like
 *   a completed one; the caller mints a fresh token rather than re-sending
 *   the same one; there is no way to retry with a token already spent.
 */
export interface AccessToken {
  token: string;
  purpose: AccessTokenPurpose;
  /** ISO instant. For a preview token, always ~120s out from mint time. */
  expiresAt: string;
  singleUse: boolean;
}
