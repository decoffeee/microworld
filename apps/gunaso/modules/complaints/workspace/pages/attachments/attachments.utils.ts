import {
  ATTACHMENT_BADGES,
  downloadEndpointPath,
  previewEndpointPath,
  UNAVAILABLE_REASONS,
  UPLOAD_ERROR_COPY,
  type AttachmentBadge,
} from "./attachments.constants";
import {
  AttachmentUploadError,
  type Attachment,
  type AttachmentPolicy,
  type AttachmentQuotaUsage,
} from "./attachments.types";

/**
 * Parses one of the policy's string-typed numbers.
 *
 * **Why this function exists at all.** The API sends every quota number as a
 * string (`"52428800"`, not `52428800`). Comparing a string to a number in
 * JavaScript coerces one side implicitly and comparing two strings numerically
 * ("9" > "10" is `true` — lexicographic order) silently lets an oversized file
 * through a size check that looked correct in a quick test. Every comparison
 * against a policy number must go through this function first.
 */
export function parseQuotaNumber(value: string): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new Error(`Policy sent a non-numeric quota value: "${value}"`);
  }
  return parsed;
}

/** Bytes as a short, human string — `1.4 MB`, `640 KB`, `4 KB`. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${round1(kb)} KB`;
  const mb = kb / 1024;
  return `${round1(mb)} MB`;
}

function round1(value: number): string {
  return (Math.round(value * 10) / 10).toString();
}

/**
 * Quota usage, computed from the live policy and the live attachment list.
 *
 * Deleted attachments are never returned by the list endpoint, so summing
 * exactly what the list contains already excludes them — quarantined ones
 * remain in the array and rightly count against the budget.
 */
export function computeQuotaUsage(
  policy: AttachmentPolicy,
  attachments: Attachment[],
): AttachmentQuotaUsage {
  const maxBytes = parseQuotaNumber(policy.maxTotalBytesPerComplaint);
  const fileLimit = parseQuotaNumber(policy.maxFilesPerComplaint);
  const usedBytes = attachments.reduce((sum, a) => sum + a.sizeBytes, 0);
  const fileCount = attachments.length;

  return {
    usedBytes,
    maxBytes,
    fileCount,
    fileLimit,
    usedPercent: maxBytes > 0 ? (usedBytes / maxBytes) * 100 : 0,
    isOverBudget: usedBytes >= maxBytes || fileCount >= fileLimit,
  };
}

/**
 * The one badge a row may show.
 *
 * Reads `status` for the workflow words and `isCertifiedClean` — never
 * `isSafe` — for the one claim that can be wrong: whether "available" means
 * "clean" or "usable, but never vouched for". This split is the single most
 * load-bearing piece of logic on this screen; see `attachments.types.ts`.
 */
export function attachmentBadge(attachment: Attachment): AttachmentBadge {
  switch (attachment.status) {
    case "awaiting_inspection":
      return ATTACHMENT_BADGES.awaitingInspection;
    case "under_review":
      return ATTACHMENT_BADGES.underReview;
    case "held":
      return ATTACHMENT_BADGES.held;
    case "archived":
      return ATTACHMENT_BADGES.archived;
    case "available":
      return attachment.isCertifiedClean
        ? ATTACHMENT_BADGES.scannedClean
        : ATTACHMENT_BADGES.releasedOverInfected;
    default: {
      // Exhaustiveness guard — a new AttachmentStatus must add a case above,
      // never fall through to a silent default.
      const neverStatus: never = attachment.status;
      throw new Error(`Unhandled attachment status: ${String(neverStatus)}`);
    }
  }
}

/**
 * Why Preview is missing, or `null` when it isn't.
 *
 * Gates on `isPreviewable` — never `status` — per the rule in
 * `attachments.types.ts`. The reason text is derived from `status` purely
 * for the human-readable explanation, which is allowed: only the gate itself
 * must never read `status`.
 */
export function previewUnavailableReason(
  attachment: Attachment,
): string | null {
  if (attachment.isPreviewable) return null;
  if (
    attachment.status === "awaiting_inspection" ||
    attachment.status === "under_review"
  ) {
    return UNAVAILABLE_REASONS.awaitingInspection;
  }
  if (attachment.status === "held") return UNAVAILABLE_REASONS.held;
  return UNAVAILABLE_REASONS.notPreviewable;
}

/** Why Download is missing, or `null` when it isn't. Gates on `isDownloadable`. */
export function downloadUnavailableReason(
  attachment: Attachment,
): string | null {
  if (attachment.isDownloadable) return null;
  if (
    attachment.status === "awaiting_inspection" ||
    attachment.status === "under_review"
  ) {
    return UNAVAILABLE_REASONS.awaitingInspection;
  }
  return UNAVAILABLE_REASONS.held;
}

/** One line per distinct upload refusal — see `attachments.types.ts`. */
export function uploadErrorMessage(error: unknown): string {
  if (error instanceof AttachmentUploadError) {
    const copy = UPLOAD_ERROR_COPY[error.code] ?? error.message;
    if (error.code === "COMPLAINT_QUOTA_EXCEEDED" && error.remainingBytes) {
      // Parsed here too — the string arrives on the error exactly as it does
      // on the policy, and the same lexicographic-comparison trap applies.
      const remaining = parseQuotaNumber(error.remainingBytes);
      return `${copy} ${formatBytes(remaining)} remaining.`;
    }
    return copy;
  }
  return "The upload did not complete.";
}

/**
 * The API's base URL, read directly from the env var rather than through the
 * app's configured Axios instance. `lib/api.ts` unwraps every response as
 * `{ success, data, meta }`; preview and download both answer with raw bytes
 * and no envelope, so building the URL by hand and letting the browser (or a
 * plain `fetch`) hit it directly is correct here, not a workaround.
 */
function apiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL ?? "";
}

/**
 * The inline-preview URL for a minted preview token.
 *
 * The token rides as a query parameter on purpose (sequence.md): a blob URL
 * would be served from this app's own origin and would carry none of the
 * response's security headers, and an `<iframe>`/native viewer needs a real
 * URL to open, not a fetch result. The token is reusable for 120s and
 * supports range requests, which is what lets a PDF viewer seek — safe to
 * open more than once within the window.
 */
export function previewUrl(attachmentId: string, token: string): string {
  return `${apiBaseUrl()}${previewEndpointPath(attachmentId)}?token=${encodeURIComponent(token)}`;
}

/**
 * Redeems a **single-use** download token and saves the file.
 *
 * The audit row is written before the first byte, so a network failure here
 * has already spent the token — retrying this exact call with the same token
 * will not work and must not be attempted. The caller (`attachments.hooks.ts`
 * `useDownloadAttachment`) recovers by re-running the whole mutation, which
 * mints a **fresh** token rather than resending this one.
 */
export async function downloadWithToken(
  attachmentId: string,
  token: string,
  filename: string,
): Promise<void> {
  const response = await fetch(
    `${apiBaseUrl()}${downloadEndpointPath(attachmentId)}`,
    { headers: { "X-Attachment-Token": token } },
  );

  if (!response.ok) {
    throw new Error(
      "The download did not complete. The token is now spent — mint a new one before trying again.",
    );
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}
