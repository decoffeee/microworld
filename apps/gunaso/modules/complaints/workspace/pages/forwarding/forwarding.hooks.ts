"use client";

import { createQueryKeys, useAppMutation } from "@peppermint/admin";
import { useQuery } from "@tanstack/react-query";

import {
  cancelForwardingDraft,
  createForwardingDraft,
  fetchAwaitingInspectionCount,
  fetchForwardableAttachments,
  fetchForwardingBodies,
  fetchForwardingEvents,
  markForwardingDraftReady,
  updateForwardingDraft,
} from "./forwarding.api";
import type {
  ForwardingDraftPayload,
  ForwardingEvent,
} from "./forwarding.types";

/**
 * Array-form keys (`usage-doc/admin/primitives.md`). One factory covers every
 * read this tab makes — the events list, the body directory, and the
 * forwardable-attachment list are told apart by the `scope` tag inside
 * `.list()`, so `forwardingKeys.lists()` still invalidates all three at once
 * after a mutation that could affect any of them.
 */
export const forwardingKeys = createQueryKeys("forwarding");

/**
 * Every handoff of this complaint — previous and in-progress.
 *
 * `enabled` exists for the readers outside this tab. A draft has no handoffs
 * and never will until it is registered, so the pipeline and the stage panel
 * turn the read off rather than asking a question whose answer they already
 * know. Those callers would otherwise have to split themselves into two
 * components just to avoid calling a hook.
 */
export function useForwardingEvents(complaintId: string, enabled = true) {
  return useQuery({
    queryKey: forwardingKeys.list({ scope: "events", complaintId }),
    queryFn: () => fetchForwardingEvents(complaintId),
    enabled: enabled && Boolean(complaintId),
  });
}

/** The sendable-body directory, for the destination picker. */
export function useForwardingBodies() {
  return useQuery({
    queryKey: forwardingKeys.list({ scope: "bodies" }),
    queryFn: () => fetchForwardingBodies(),
  });
}

/** Cleared files this complaint may reference on a handoff. */
export function useForwardableAttachments(complaintId: string) {
  return useQuery({
    queryKey: forwardingKeys.list({
      scope: "forwardable-attachments",
      complaintId,
    }),
    queryFn: () => fetchForwardableAttachments(complaintId),
    enabled: Boolean(complaintId),
  });
}

/** How many files are still awaiting inspection and cannot be offered. */
export function useAwaitingInspectionCount(complaintId: string) {
  return useQuery({
    queryKey: forwardingKeys.list({
      scope: "awaiting-inspection",
      complaintId,
    }),
    queryFn: () => fetchAwaitingInspectionCount(complaintId),
    enabled: Boolean(complaintId),
  });
}

/**
 * Create-or-update the draft in one call, chosen by whether an event id is
 * already known. The draft form never has to branch on this itself.
 */
export function useSaveForwardingDraft(complaintId: string) {
  return useAppMutation({
    mutationFn: ({
      eventId,
      payload,
    }: {
      eventId: string | null;
      payload: ForwardingDraftPayload;
    }): Promise<ForwardingEvent> =>
      eventId
        ? updateForwardingDraft(eventId, payload)
        : createForwardingDraft(complaintId, payload),
    successMessage: "Draft saved. Still editable, still unsent.",
    invalidateKeys: [forwardingKeys.lists()],
  });
}

/**
 * Step 1 → 2. Never sends and never confirms — the caller navigates to the
 * preview route once this resolves.
 */
export function useMarkForwardingDraftReady() {
  return useAppMutation({
    mutationFn: (eventId: string) => markForwardingDraftReady(eventId),
    invalidateKeys: [forwardingKeys.lists()],
  });
}

/** Cancel a draft. Refused server-side on anything past `draft`. */
export function useCancelForwardingDraft() {
  return useAppMutation({
    mutationFn: (eventId: string) => cancelForwardingDraft(eventId),
    successMessage: "Draft cancelled.",
    invalidateKeys: [forwardingKeys.lists()],
  });
}
