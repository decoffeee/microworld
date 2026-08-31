import type { DualDate } from "../../workspace.types";

/**
 * Attachments — the workspace's file layer for one complaint (UC-006 / UC-020).
 *
 * **Every upload lands quarantined and stays unusable until an administrator
 * inspects it.** No scanner is configured in this deployment — that is the
 * system working as designed, not a fault, and every surface that reports an
 * upload's outcome must say so rather than implying something failed.
 *
 * ## The four booleans — read this before touching any affordance
 *
 * `status` narrates *how a file got here* and exists so a badge and a human
 * can name the workflow position ("awaiting inspection", "held", "archived").
 * **No affordance and no safety claim may ever branch on it.** Four separate
 * fields carry the real decisions, and they are modelled as four separate
 * booleans on purpose — collapsing them back into one flag is exactly the bug
 * this file exists to prevent:
 *
 * - `isPreviewable` — decides whether a Preview control exists at all. A
 *   spreadsheet or a text file is never previewable, in any safety state —
 *   this is a format fact, not a trust decision.
 * - `isDownloadable` — decides whether a Download control exists.
 * - `isCertifiedClean` — decides what a badge is allowed to **claim**. `true`
 *   only when an administrator's verdict was clean. A file released **over**
 *   an infected verdict is usable but this stays `false` forever — the badge
 *   must never call it "clean".
 * - `isSafe` — the actual access gate behind both controls above.
 *
 * These four genuinely diverge: the row released over an infected verdict is
 * `isSafe: true`, `isDownloadable: true`, `isPreviewable` per its format, and
 * `isCertifiedClean: false` — usable, but never vouched for. Read the exact
 * field the decision needs; never read `status` as a stand-in for any of them.
 */
export type AttachmentStatus =
  "awaiting_inspection" | "under_review" | "held" | "available" | "archived";

/** One file, as the workspace reads it. */
export interface Attachment {
  id: string;
  complaintId: string;
  /**
   * The name exactly as the uploader gave it — Devanagari, spaces, whatever
   * it was. Never the server's ASCII-safe storage key; showing that instead
   * would make an operator unable to recognise their own upload.
   */
  originalFilename: string;
  sizeBytes: number;
  mimeType: string;
  /** The workflow narrative — badge words and nothing else. See file header. */
  status: AttachmentStatus;
  uploadedAt: DualDate;
  uploadedByName: string;
  isPreviewable: boolean;
  isDownloadable: boolean;
  isCertifiedClean: boolean;
  isSafe: boolean;
}

/**
 * The live upload policy — `GET /attachments/policy/`.
 *
 * **Every numeric field arrives as a string.** This is the API's contract,
 * not an accident: parse with `parseQuotaNumber` (`attachments.utils.ts`)
 * before any comparison. A stray `"10485760" > sizeBytes` string comparison
 * would silently let a 9-byte file past a "10485760"-byte limit — string
 * comparison is lexicographic, not numeric.
 */
export interface AttachmentPolicy {
  /** Lower-case, no leading dot — e.g. `"pdf"`, `"jpg"`. */
  allowedExtensions: string[];
  /** Largest single file allowed, in bytes, as a string. */
  maxFileSizeBytes: string;
  /** Total bytes this complaint may hold across every attachment, as a string. */
  maxTotalBytesPerComplaint: string;
  /** Total file count this complaint may hold, as a string. */
  maxFilesPerComplaint: string;
  version: string;
}

/**
 * Quota usage, derived client-side from the policy and the live attachment
 * list — there is no separate usage endpoint in this seam. Quarantined files
 * count against the quota; a deleted file is never returned by the list
 * endpoint at all, so summing the list the server actually returns already
 * excludes it without any special-casing here.
 */
export interface AttachmentQuotaUsage {
  usedBytes: number;
  maxBytes: number;
  fileCount: number;
  fileLimit: number;
  usedPercent: number;
  isOverBudget: boolean;
}

export type AttachmentAccessIntent = "preview" | "download";

/**
 * `POST /attachments/attachments/{id}/access-token/` response.
 *
 * A preview token is reusable for 120 seconds and permits range requests —
 * what lets the browser's native PDF viewer seek. A download token is
 * **single-use**, and the audit row is written before the first byte: an
 * aborted transfer still spends it. Never resend a request with a spent
 * token — mint a new one instead. `singleUse` is the field that tells the two
 * apart; branch the retry logic on it, not on `intent`.
 */
export interface AttachmentAccessToken {
  token: string;
  expiresInSeconds: number;
  singleUse: boolean;
}

/**
 * The four upload refusals UC-006 requires be told apart — never collapsed
 * into one generic "upload failed" message.
 *
 * - `EXTENSION_PROHIBITED` — an executable or otherwise forbidden type.
 *   **Permanent.** This is never a retry; picking the same file again
 *   produces the same refusal.
 * - `NOT_ON_ALLOWLIST` — a real file type, just not one this deployment
 *   accepts. The refusal must show the live allowlist, not a static one.
 * - `MIME_MISMATCH` / `CONTENT_NOT_RECOGNIZED` — the bytes contradict the
 *   claimed type, or could not be identified at all.
 * - `COMPLAINT_QUOTA_EXCEEDED` — over the per-file size or the complaint's
 *   remaining budget. Carries `remainingBytes`, itself a string per the same
 *   parse-before-compare rule as the policy.
 */
export type AttachmentUploadErrorCode =
  | "EXTENSION_PROHIBITED"
  | "NOT_ON_ALLOWLIST"
  | "MIME_MISMATCH"
  | "CONTENT_NOT_RECOGNIZED"
  | "COMPLAINT_QUOTA_EXCEEDED";

export class AttachmentUploadError extends Error {
  code: AttachmentUploadErrorCode;
  /** Present only for `COMPLAINT_QUOTA_EXCEEDED` — a string, per the API. */
  remainingBytes?: string;

  constructor(
    code: AttachmentUploadErrorCode,
    message: string,
    remainingBytes?: string,
  ) {
    super(message);
    this.name = "AttachmentUploadError";
    this.code = code;
    this.remainingBytes = remainingBytes;
  }
}
