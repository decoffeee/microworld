/**
 * Fixed strings and lookup tables for the Attachments tab.
 *
 * Deliberately small — every number an operator sees (quota, size limit,
 * allowed extensions) comes from the live policy (`attachments.hooks.ts` →
 * `useAttachmentPolicy`), never from here. What lives here is copy: the
 * badge labels and the "why is this button gone" reasons, which are product
 * language, not server data.
 */

/** One row's badge — words plus a Mantine color, never color alone. */
export interface AttachmentBadge {
  label: string;
  color: "yellow" | "red" | "green" | "gray" | "orange";
}

/**
 * The badge vocabulary, in the exact words UC-006 fixes.
 *
 * `scannedClean` and `releasedOverInfected` are both reachable only from
 * `status: "available"` — which one applies is decided by `isCertifiedClean`,
 * never by `status` alone. See `attachments.utils.ts#attachmentBadge`.
 */
export const ATTACHMENT_BADGES = {
  awaitingInspection: { label: "Awaiting inspection", color: "yellow" },
  underReview: { label: "Under review", color: "yellow" },
  held: { label: "Held", color: "red" },
  scannedClean: { label: "Scanned clean", color: "green" },
  releasedOverInfected: {
    label: "Released over an infected verdict",
    color: "orange",
  },
  archived: { label: "Archived", color: "gray" },
} as const satisfies Record<string, AttachmentBadge>;

/**
 * The three (of four) reasons an affordance can be missing that are not
 * self-evident from the badge above. "Archived" already reads as a reason on
 * its own badge; these cover the rest, so a greyed control is never silent
 * about why.
 */
export const UNAVAILABLE_REASONS = {
  awaitingInspection: "Awaiting inspection — nobody has cleared this file yet.",
  held: "Hold upheld by an administrator. Not accessible.",
  notPreviewable: "This file type does not render inline. Download it instead.",
} as const;

/** Upload refusal copy, one line per distinct code — never one generic message. */
export const UPLOAD_ERROR_COPY: Record<string, string> = {
  EXTENSION_PROHIBITED:
    "That file type is never accepted here. This is permanent — choosing the same file again will not work.",
  NOT_ON_ALLOWLIST: "That file type isn't on this deployment's allowed list.",
  MIME_MISMATCH:
    "The file's contents don't match what its name claims. Content not recognised.",
  CONTENT_NOT_RECOGNIZED: "The file's contents could not be identified.",
  COMPLAINT_QUOTA_EXCEEDED: "Over the size or budget limit for this complaint.",
};

/** The endpoint that serves preview bytes, relative to the API base URL. */
export function previewEndpointPath(attachmentId: string): string {
  return `/attachments/attachments/${attachmentId}/preview/`;
}

/** The endpoint that serves download bytes, relative to the API base URL. */
export function downloadEndpointPath(attachmentId: string): string {
  return `/attachments/attachments/${attachmentId}/download/`;
}
