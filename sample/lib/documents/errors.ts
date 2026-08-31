/**
 * Documents-domain error handling — the frozen error-code → user-message +
 * UI-state map, following `lib/work/errors.ts`. Every code traces to
 * docs/api-contracts/documents.md "Error codes".
 *
 * Three codes here are states rather than errors, and the `ui` value says so:
 *
 * - `VERSION_NOT_RELEASED` is "awaiting security scan". No retry button — a
 *   retry cannot change it.
 * - `RETENTION_NOT_DUE` carries the due date in `details.retention_due_at`;
 *   show the date, not a bare refusal.
 * - A `403` on download after a successful metadata read is *designed*
 *   behaviour: read authority and download authority are separate.
 */

import type { AxiosError } from "axios";

export interface DocumentsApiErrorShape {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export type DocumentsErrorUiState =
  | "auth" // 401 — session expired
  | "permission" // 403 — denied; may be download-only
  | "context_required" // 400 — organization_id missing
  | "not_found" // 404 — unknown OR invisible; never "denied"
  | "pending" // 409 — a state, not a failure; no retry
  | "conflict" // 409 — wrong lifecycle state / already done
  | "validation" // 413/415/422 — the file or the field is wrong
  | "integrity" // 500 — storage fault; never the user's fault
  | "unknown";

interface DocumentsErrorMeta {
  message: string;
  ui: DocumentsErrorUiState;
}

export const DOCUMENTS_ERROR_MESSAGES: Record<string, DocumentsErrorMeta> = {
  DOCUMENTS_DOCUMENT_PERMISSION_DENIED: {
    message: "You don't have permission to do that with this document.",
    ui: "permission",
  },
  DOCUMENTS_ORGANIZATION_REQUIRED: {
    message: "Choose which organization this applies to.",
    ui: "context_required",
  },
  DOCUMENTS_DOCUMENT_NOT_FOUND: {
    message: "That document couldn't be found.",
    ui: "not_found",
  },
  DOCUMENTS_VERSION_NOT_FOUND: {
    message: "That version couldn't be found.",
    ui: "not_found",
  },
  DOCUMENTS_RETENTION_POLICY_NOT_FOUND: {
    message: "That retention schedule couldn't be found.",
    ui: "not_found",
  },
  DOCUMENTS_LEGAL_HOLD_NOT_FOUND: {
    message: "That hold couldn't be found.",
    ui: "not_found",
  },
  DOCUMENTS_SCAN_FINDING_NOT_FOUND: {
    message: "That scan finding couldn't be found.",
    ui: "not_found",
  },
  DOCUMENTS_VERSION_NOT_RELEASED: {
    message:
      "This file is still being checked for malware and can't be downloaded yet.",
    ui: "pending",
  },
  DOCUMENTS_DOCUMENT_WITHDRAWN: {
    message:
      "This document has been withdrawn, so its file is no longer served. Its record and history remain.",
    ui: "conflict",
  },
  DOCUMENTS_DOCUMENT_INVALID_STATE: {
    message: "That isn't possible in this document's current state.",
    ui: "conflict",
  },
  DOCUMENTS_DOCUMENT_ALREADY_DISPOSED: {
    message: "This document has already been disposed of.",
    ui: "conflict",
  },
  DOCUMENTS_DOCUMENT_DISPOSED: {
    message: "This document has been disposed of.",
    ui: "conflict",
  },
  DOCUMENTS_RETENTION_NOT_ASSIGNED: {
    message:
      "Give this document a retention schedule first — disposal needs a rule behind it.",
    ui: "conflict",
  },
  DOCUMENTS_RETENTION_NOT_DUE: {
    message: "This document's retention period hasn't elapsed yet.",
    ui: "conflict",
  },
  DOCUMENTS_DOCUMENT_UNDER_LEGAL_HOLD: {
    message:
      "An open legal hold protects this document. Every open hold has to be released before it can be disposed of.",
    ui: "conflict",
  },
  DOCUMENTS_LEGAL_HOLD_ALREADY_RELEASED: {
    message: "That hold has already been released.",
    ui: "conflict",
  },
  DOCUMENTS_VERSION_ALREADY_REJECTED: {
    message: "This version's release has already been revoked.",
    ui: "conflict",
  },
  DOCUMENTS_RETENTION_POLICY_KEY_EXISTS: {
    message: "A retention schedule with that key already exists here.",
    ui: "conflict",
  },
  DOCUMENTS_UPLOAD_IDEMPOTENCY_CONFLICT: {
    message: "That upload has already been recorded.",
    ui: "conflict",
  },
  DOCUMENTS_FILE_MIME_NOT_ALLOWED: {
    message: "That file type isn't accepted.",
    ui: "validation",
  },
  DOCUMENTS_FILE_TOO_LARGE: {
    message: "That file is too large. Nothing was stored.",
    ui: "validation",
  },
  DOCUMENTS_FILE_UNREADABLE: {
    message:
      "That file couldn't be read — it may be corrupt, or not the type it claims to be.",
    ui: "validation",
  },
  DOCUMENTS_FILE_EMPTY: {
    message: "That file is empty.",
    ui: "validation",
  },
  DOCUMENTS_BLOB_CHECKSUM_MISMATCH: {
    message:
      "This file failed its integrity check and wasn't served. This isn't something you did — please report it.",
    ui: "integrity",
  },
  DOCUMENTS_BLOB_MISSING: {
    message:
      "This file's stored contents couldn't be found. This isn't something you did — please report it.",
    ui: "integrity",
  },
  DOCUMENTS_ZONE_NOT_WRITABLE: {
    message: "Storage isn't accepting files right now. Please report it.",
    ui: "integrity",
  },
  DOCUMENTS_SCANNER_UNAVAILABLE: {
    message:
      "The malware scanner isn't reachable. Files can still be uploaded; they'll stay quarantined until it returns.",
    ui: "pending",
  },
  DOCUMENTS_RELEASE_UNAVAILABLE: {
    message: "This file can't be released yet.",
    ui: "pending",
  },
};

const UNKNOWN: DocumentsErrorMeta = {
  message: "Something went wrong. Please try again.",
  ui: "unknown",
};

/** Pull the structured error envelope off a rejected api call. */
export function getDocumentsApiError(error: unknown): DocumentsApiErrorShape {
  const axiosError = error as AxiosError<{ error?: DocumentsApiErrorShape }>;
  const apiError = axiosError?.response?.data?.error;
  if (apiError?.code) return apiError;
  return { code: "UNKNOWN_ERROR", message: UNKNOWN.message };
}

export function getDocumentsErrorStatus(error: unknown): number | undefined {
  return (error as AxiosError | undefined)?.response?.status;
}

export function getDocumentsErrorMessage(error: unknown): string {
  const { code, message } = getDocumentsApiError(error);
  return DOCUMENTS_ERROR_MESSAGES[code]?.message ?? message ?? UNKNOWN.message;
}

export function getDocumentsErrorUiState(
  error: unknown,
): DocumentsErrorUiState {
  const { code } = getDocumentsApiError(error);
  const known = DOCUMENTS_ERROR_MESSAGES[code]?.ui;
  if (known) return known;
  switch (getDocumentsErrorStatus(error)) {
    case 401:
      return "auth";
    case 403:
      return "permission";
    case 404:
      return "not_found";
    case 409:
      return "conflict";
    case 410:
      return "conflict";
    case 413:
    case 415:
    case 422:
      return "validation";
    case 500:
      return "integrity";
    default:
      return "unknown";
  }
}

/**
 * The MIME types the server actually accepts, from a rejected upload. The
 * allowlist is authoritative in `details.allowed` — render that rather than the
 * client's static copy, which can drift from a redeployed backend.
 */
export function getAllowedMimeTypes(error: unknown): string[] | null {
  const details = getDocumentsApiError(error).details;
  const allowed = details?.allowed;
  if (Array.isArray(allowed) && allowed.every((v) => typeof v === "string")) {
    return allowed;
  }
  return null;
}

/**
 * When a document's retention period elapses, from a `RETENTION_NOT_DUE`
 * refusal. Show the date rather than a bare error.
 */
export function getRetentionDueAt(error: unknown): string | null {
  const value = getDocumentsApiError(error).details?.retention_due_at;
  return typeof value === "string" ? value : null;
}

/**
 * True when the failure is "not ready yet" rather than "went wrong" — render a
 * state, never a retry button. Nothing the user does will change it.
 */
export function isDocumentPending(error: unknown): boolean {
  return getDocumentsErrorUiState(error) === "pending";
}

/**
 * True for a storage-integrity fault. Never the user's fault: show a support
 * message and alert operations rather than suggesting a retry.
 */
export function isDocumentIntegrityFault(error: unknown): boolean {
  return getDocumentsErrorUiState(error) === "integrity";
}
