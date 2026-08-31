"use client";

import { createQueryKeys, useAppMutation } from "@peppermint/admin";
import { useQuery } from "@tanstack/react-query";

import {
  archiveAttachment,
  fetchAttachmentPolicy,
  fetchAttachments,
  mintAccessToken,
  uploadAttachment,
} from "./attachments.api";
import type { Attachment } from "./attachments.types";
import {
  downloadWithToken,
  previewUrl,
  uploadErrorMessage,
} from "./attachments.utils";

/** Array-form keys for the per-complaint attachment list. */
export const attachmentKeys = createQueryKeys("attachments");
/** A separate resource: the policy is app-wide, not per-complaint. */
export const attachmentPolicyKeys = createQueryKeys("attachment-policy");

/** The live file list for one complaint. Every row on this tab reads it. */
export function useAttachments(complaintId: string) {
  return useQuery({
    queryKey: attachmentKeys.list({ complaintId }),
    queryFn: () => fetchAttachments(complaintId),
  });
}

/**
 * The live upload policy. `staleTime: Infinity` because the allowlist and
 * size limits change by deployment config, not by anything a staff session
 * does — refetch on the next full page load is enough, and every request in
 * between is a request this tab doesn't need to make.
 */
export function useAttachmentPolicy() {
  return useQuery({
    queryKey: attachmentPolicyKeys.lists(),
    queryFn: fetchAttachmentPolicy,
    staleTime: Number.POSITIVE_INFINITY,
  });
}

/**
 * One file at a time, by construction — the mutation variable is a single
 * `File`, not an array, so a bulk call site is a type error before it is a
 * runtime one.
 *
 * The success message says "awaiting inspection" rather than "uploaded" on
 * purpose: an operator watching a green notification land needs to read
 * immediately that the file is not yet usable, not infer it from the row.
 */
export function useUploadAttachment(complaintId: string) {
  return useAppMutation<Attachment, unknown, File>({
    mutationFn: (file) => uploadAttachment(complaintId, file),
    successMessage:
      "Uploaded — awaiting inspection. No scanner is configured in this deployment; an administrator will review it.",
    errorMessage: (error) => uploadErrorMessage(error),
    invalidateKeys: [attachmentKeys.lists()],
  });
}

/** Archiving is a filing decision, never a safety one — see `attachments.api.ts`. */
export function useArchiveAttachment(complaintId: string) {
  return useAppMutation<Attachment, unknown, string>({
    mutationFn: (attachmentId) => archiveAttachment(attachmentId),
    successMessage:
      "Archived. Still downloadable — archiving is a filing decision, not a safety one.",
    invalidateKeys: [attachmentKeys.list({ complaintId })],
  });
}

interface OpenPreviewVariables {
  attachmentId: string;
}

/**
 * Mint-then-open, as one mutation. Opening a new tab is silent on success —
 * a notification for a navigation the operator just watched happen would be
 * noise, not information.
 */
export function useOpenPreview() {
  return useAppMutation<void, unknown, OpenPreviewVariables>({
    mutationFn: async ({ attachmentId }) => {
      const token = await mintAccessToken(attachmentId, "preview");
      window.open(
        previewUrl(attachmentId, token.token),
        "_blank",
        "noopener,noreferrer",
      );
    },
    errorMessage: "Could not open a preview. Try again.",
  });
}

interface DownloadVariables {
  attachmentId: string;
  filename: string;
}

/**
 * Mint-then-redeem, as one mutation, so a retry after a failed transfer
 * re-runs the whole flow and mints a **fresh** token rather than resending
 * the spent one — see `attachments.utils.ts#downloadWithToken`.
 */
export function useDownloadAttachment() {
  return useAppMutation<void, unknown, DownloadVariables>({
    mutationFn: async ({ attachmentId, filename }) => {
      const token = await mintAccessToken(attachmentId, "download");
      await downloadWithToken(attachmentId, token.token, filename);
    },
    errorMessage:
      "The download did not complete. The token is spent — this button mints a new one on the next try.",
  });
}
