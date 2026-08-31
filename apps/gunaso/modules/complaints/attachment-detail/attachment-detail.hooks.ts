"use client";

import { createQueryKeys, useAppMutation } from "@peppermint/admin";
import { useQuery } from "@tanstack/react-query";

import {
  archiveAttachment,
  fetchAccessEvents,
  fetchAttachment,
  fetchAttachmentIntegrity,
  fetchAttachmentUsage,
  mintAccessToken,
} from "./attachment-detail.api";
import type { UsageReference } from "./attachment-detail.types";

/** Array-form keys — see `usage-doc/admin/primitives.md`. */
export const attachmentKeys = createQueryKeys("attachment");

/**
 * The core attachment record.
 *
 * `retry: false` for the same reason `useComplaint` in the workspace disables
 * it: the failure worth telling apart is "no such attachment", and retrying a
 * 404 three times only delays showing that.
 */
export function useAttachment(id: string) {
  return useQuery({
    queryKey: attachmentKeys.detail(id),
    queryFn: () => fetchAttachment(id),
    retry: false,
  });
}

/**
 * The safety block. Kept as its own query — mirroring `/integrity/` being its
 * own endpoint — so a slow or failed integrity read never blocks the header,
 * the trail, or the archive action from rendering off the base record alone.
 */
export function useAttachmentIntegrity(id: string) {
  return useQuery({
    queryKey: [...attachmentKeys.detail(id), "integrity"],
    queryFn: () => fetchAttachmentIntegrity(id),
  });
}

/** "Who has touched this file" — append-only, rendered via `AppendOnlyTrail`. */
export function useAccessEvents(id: string) {
  return useQuery({
    queryKey: [...attachmentKeys.detail(id), "access-events"],
    queryFn: () => fetchAccessEvents(id),
  });
}

/**
 * "Where else this file is used", fetched only once the operator asks for
 * it — the endpoint is complaint-scoped and answers for every attachment on
 * the complaint, so there is no reason to pay for it before the disclosure
 * that shows the answer is even open.
 */
export function useAttachmentUsage(
  complaintId: string,
  attachmentId: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: [...attachmentKeys.detail(attachmentId), "usage", complaintId],
    queryFn: () => fetchAttachmentUsage(complaintId),
    enabled,
    select: (entries): UsageReference[] =>
      entries.find((entry) => entry.attachmentId === attachmentId)
        ?.usedInComplaints ?? [],
  });
}

/**
 * Archive — an administrator action, permanent in the sense that there is no
 * restore, but the bytes are kept (see `AttachmentRecord.isArchived`).
 * Invalidates only this attachment's own keys: archiving one file does not
 * change any list this page does not own.
 */
export function useArchiveAttachment(id: string) {
  return useAppMutation({
    mutationFn: () => archiveAttachment(id),
    successMessage:
      "Archived. The file's bytes are kept; it is hidden from use.",
    invalidateKeys: [attachmentKeys.detail(id)],
  });
}

/**
 * The viewer's own preview token.
 *
 * Modelled as a query, not a mutation: a preview token is reusable for 120
 * seconds and permits range requests, so re-deriving it declaratively off
 * `enabled` is safe — there is no "spend" to protect against the way there is
 * for a download. `staleTime` is short of the token's own TTL so a component
 * that stays mounted past 120s asks for a fresh one rather than handing a PDF
 * viewer a token the server has already forgotten.
 */
export function usePreviewToken(id: string, enabled: boolean) {
  return useQuery({
    queryKey: [...attachmentKeys.detail(id), "access-token", "preview"],
    queryFn: () => mintAccessToken(id, "preview"),
    enabled,
    staleTime: 90_000,
  });
}

/**
 * The download token — deliberately a **mutation**, not a query. A download
 * token is single-use and an aborted transfer spends it exactly like a
 * completed one, so minting it must happen under the operator's click, once,
 * never silently re-derived from a cache the way `usePreviewToken` is.
 */
export function useMintDownloadToken(id: string) {
  return useAppMutation({
    mutationFn: () => mintAccessToken(id, "download"),
  });
}

/**
 * The Preview action's own mint, distinct from `usePreviewToken`.
 *
 * `usePreviewToken` backs the inline viewer and is declarative (it re-derives
 * off `enabled`); this backs the side-panel "Preview" button, which opens the
 * file in a new tab and therefore needs a token minted at the moment of the
 * click, not whatever the viewer happened to cache.
 */
export function useOpenPreviewToken(id: string) {
  return useAppMutation({
    mutationFn: () => mintAccessToken(id, "preview"),
  });
}
