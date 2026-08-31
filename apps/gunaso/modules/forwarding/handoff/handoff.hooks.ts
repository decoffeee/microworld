"use client";

import { createQueryKeys, useAppMutation } from "@peppermint/admin";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import {
  archiveHandoff,
  cancelHandoff,
  confirmHandoff,
  fetchHandoffAttempts,
  fetchHandoffEvent,
  fetchHandoffPreview,
  fetchReferencedEvidence,
  returnHandoffToDraft,
} from "./handoff.api";

/** Array-form keys — see `usage-doc/admin/primitives.md`. */
export const handoffKeys = createQueryKeys("handoff");

/**
 * The live projection on the preview screen.
 *
 * `retry: false` because a 404 here (the event was never created, or the
 * complaint's draft was withdrawn) is an answer, not a transient failure.
 */
export function useHandoffPreview(eventId: string) {
  return useQuery({
    queryKey: handoffKeys.detail(eventId).concat("preview"),
    queryFn: () => fetchHandoffPreview(eventId),
    retry: false,
  });
}

export function useReferencedEvidence(eventId: string) {
  return useQuery({
    queryKey: handoffKeys.detail(eventId).concat("evidence"),
    queryFn: () => fetchReferencedEvidence(eventId),
    retry: false,
  });
}

/**
 * The handoff record itself, polled by the detail screen.
 *
 * `refetchInterval` is supplied by the caller (`usePollingInterval`), not
 * hard-coded here, so the same hook works whether or not the record is still
 * moving — the interval function itself returns `false` at a terminal state.
 */
export function useHandoffEvent(
  eventId: string,
  refetchInterval: false | (() => number | false),
) {
  return useQuery({
    queryKey: handoffKeys.detail(eventId),
    queryFn: () => fetchHandoffEvent(eventId),
    retry: false,
    refetchInterval,
  });
}

/**
 * The append-only delivery trail, polled alongside the event so a new
 * attempt row and a status change never land on screen a beat apart.
 */
export function useHandoffAttempts(
  eventId: string,
  refetchInterval: false | (() => number | false),
) {
  return useQuery({
    queryKey: handoffKeys.detail(eventId).concat("attempts"),
    queryFn: () => fetchHandoffAttempts(eventId),
    retry: false,
    refetchInterval,
  });
}

/**
 * Confirming hands the grievance to an external office and cannot be
 * recalled. `retry: false` is explicit and load-bearing: the server throttles
 * confirm to 60/h, and a client-side auto-retry on top of that throttle would
 * be the one thing this mutation must never do.
 */
export function useConfirmHandoff(eventId: string) {
  const queryClient = useQueryClient();
  return useAppMutation({
    mutationFn: (reason: string) => confirmHandoff(eventId, reason),
    successMessage: "Confirmed. The handoff is queued for delivery.",
    retry: false,
    onSuccess: () => {
      // The preview's own query key includes "preview"; invalidate the whole
      // detail branch so a re-visit reads the now-frozen copy, not a cached
      // live one.
      void queryClient.invalidateQueries({
        queryKey: handoffKeys.detail(eventId),
      });
    },
  });
}

/**
 * Cancel is refused once the worker has started sending. That refusal
 * surfaces through `useAppMutation`'s built-in error notification — there is
 * no special-case handling here, because hiding the button ahead of time
 * would be the optimistic lie the wireframe explicitly rules out.
 */
export function useCancelHandoff(eventId: string) {
  return useAppMutation({
    mutationFn: (reason: string) => cancelHandoff(eventId, reason),
    successMessage: "Handoff cancelled.",
    retry: false,
    invalidateKeys: [handoffKeys.detail(eventId)],
  });
}

export function useArchiveHandoff(eventId: string) {
  return useAppMutation({
    mutationFn: () => archiveHandoff(eventId),
    successMessage: "Archived.",
    retry: false,
    invalidateKeys: [handoffKeys.detail(eventId)],
  });
}

export function useReturnHandoffToDraft(eventId: string) {
  return useAppMutation({
    mutationFn: () => returnHandoffToDraft(eventId),
    retry: false,
    invalidateKeys: [handoffKeys.detail(eventId)],
  });
}
