/**
 * Document upload.
 *
 * Direct multipart, streamed to disk by the backend. There are no presigned
 * URLs, no chunked or resumable protocol, and no create-then-upload two-step —
 * one request carries the bytes and the metadata together.
 *
 * The one shape trap: `organization_id` must ride in the **query string**. The
 * view reads it from query params only and never from the form body, so
 * putting it in the `FormData` produces a 400 that looks like the field is
 * missing entirely.
 */

import api from "@/lib/api";
import {
  ALLOWED_MIME_TYPES,
  MAX_UPLOAD_BYTES,
  isSanitizableMimeType,
} from "./enums";
import type { DocumentDetail, DocumentUploadPayload } from "./types";

const BASE = "/api/v1/documents";

export interface UploadOptions {
  /** 0–100, for a determinate progress bar. */
  onProgress?: (percent: number) => void;
  /** Lets a modal cancel an in-flight upload on close. */
  signal?: AbortSignal;
}

/**
 * Upload a file and create a document.
 *
 * The `201` means the bytes were stored — **not** that they can be downloaded.
 * Images are re-encoded on ingest and come back retrievable; everything else
 * is quarantined pending a malware scan. Read
 * `response.current_version.is_retrievable` and drive the UI from
 * `fileAvailability` in `./scan`; never assume a successful upload implies a
 * download button.
 */
export async function uploadDocument(
  organizationId: string,
  payload: DocumentUploadPayload,
  options?: UploadOptions,
): Promise<DocumentDetail> {
  const form = new FormData();
  form.append("file", payload.file);
  if (payload.title_np) form.append("title_np", payload.title_np);
  if (payload.title_en) form.append("title_en", payload.title_en);
  if (payload.description) form.append("description", payload.description);
  if (payload.classification) {
    form.append("classification", payload.classification);
  }
  if (payload.idempotency_key) {
    form.append("idempotency_key", payload.idempotency_key);
  }

  const { data } = await api.post<DocumentDetail>(`${BASE}/`, form, {
    // Query string, not the body — the view never reads it from the form.
    params: { organization_id: organizationId },
    signal: options?.signal,
    onUploadProgress: (event) => {
      if (!options?.onProgress || !event.total) return;
      options.onProgress(Math.round((event.loaded / event.total) * 100));
    },
  });
  return data;
}

export type UploadRejection =
  | { reason: "empty"; message: string }
  | { reason: "too_large"; message: string }
  | { reason: "mime_not_allowed"; message: string };

/**
 * Pre-flight a file before spending a round trip on it.
 *
 * Deliberately advisory. The backend sniffs the real type from the bytes
 * rather than trusting `File.type`, and enforces size *during* the streamed
 * write — so this catches the obvious cases early and the server remains the
 * authority. A file that passes here can still be refused, and the resulting
 * error's `details.allowed` is what an error message should quote.
 */
export function checkUploadable(file: File): UploadRejection | null {
  if (file.size === 0) {
    return { reason: "empty", message: "That file is empty." };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return {
      reason: "too_large",
      message: "That file is larger than the 100 MB limit.",
    };
  }
  // An empty `File.type` means the browser could not guess — let the server
  // sniff it rather than refusing something it would have accepted.
  if (
    file.type &&
    !(ALLOWED_MIME_TYPES as readonly string[]).includes(file.type)
  ) {
    return {
      reason: "mime_not_allowed",
      message: "That file type isn't accepted.",
    };
  }
  return null;
}

/**
 * What to tell someone *before* they upload. An image is available the moment
 * the upload finishes; anything else has to clear a scan first, with no
 * predictable wait. Setting that expectation up front is much better than
 * explaining an unexpected "checking…" state afterwards.
 */
export function describeExpectedAvailability(file: File): string {
  return isSanitizableMimeType(file.type)
    ? "Available to download as soon as it uploads."
    : "Will be checked for malware after uploading, so it won't be downloadable straight away.";
}
