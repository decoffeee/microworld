"use client";

import { createQueryKeys, useAppMutation } from "@peppermint/admin";
import { useQuery } from "@tanstack/react-query";

import {
  archiveNotification,
  cancelNotification,
  fetchComplaintContext,
  fetchOccurrences,
  fetchTemplates,
  pollNotificationEvent,
} from "./notification-compose.api";

/**
 * Query keys and reads/writes for the compose and detail pages.
 *
 * Array-form keys from the framework factory (`notificationKeys.lists()`
 * invalidates every list variant at once — see `usage-doc/admin/primitives.md`).
 */
export const notificationKeys = createQueryKeys("notification");

export function useTemplates() {
  return useQuery({
    queryKey: [...notificationKeys.all, "templates"],
    queryFn: fetchTemplates,
  });
}

export function useComplaintContext(complaintId: string | null) {
  return useQuery({
    queryKey: [...notificationKeys.all, "complaint-context", complaintId],
    queryFn: () => fetchComplaintContext(complaintId!),
    enabled: Boolean(complaintId),
  });
}

export function useOccurrences(complaintId: string | null) {
  return useQuery({
    queryKey: [...notificationKeys.all, "occurrences", complaintId],
    queryFn: () => fetchOccurrences(complaintId!),
    enabled: Boolean(complaintId),
  });
}

/**
 * The detail page's read, polled by the caller's own `refetchInterval`.
 *
 * `refetchInterval` is supplied by the component (from `usePollingInterval`),
 * not hard-coded here — mirrors `useHandoffEvent` in the forwarding module's
 * sibling detail page, which the same wireframe calls "the same shape". The
 * interval function itself returns `false` once `isTerminalStatus` is true, so
 * this hook does not need to know the polling policy, only how to fetch.
 */
export function useNotificationEvent(
  id: string,
  refetchInterval: false | (() => number | false),
) {
  return useQuery({
    queryKey: notificationKeys.detail(id),
    queryFn: () => pollNotificationEvent(id),
    retry: false,
    refetchInterval,
  });
}

export function useCancelNotification(id: string) {
  return useAppMutation({
    mutationFn: () => cancelNotification(id),
    successMessage: "Cancelled. No further attempt will be made.",
    invalidateKeys: [notificationKeys.detail(id)],
  });
}

export function useArchiveNotification(id: string) {
  return useAppMutation({
    mutationFn: () => archiveNotification(id),
    successMessage: "Archived.",
    invalidateKeys: [notificationKeys.detail(id)],
  });
}
