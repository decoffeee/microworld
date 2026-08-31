"use client";

import { useQuery } from "@tanstack/react-query";
import { createQueryKeys } from "@peppermint/admin";

import { fetchSupplementsQueue } from "./supplements-queue.api";
import type { SupplementQueueItem } from "./supplements-queue.types";

/**
 * Query keys and the one read behind the page.
 *
 * Array-form keys from the framework factory (`usage-doc/admin/primitives.md`).
 * There are no server-side filters or pages here — the whole queue is one
 * request — so `.lists()` (rather than a parameterised `.list()`) is the key
 * both the query and any future invalidation use.
 */
export const supplementsQueueKeys = createQueryKeys("supplements-queue");

/**
 * Short staleness, unlike the dashboard's minute. This queue is a moderation
 * console's input: an administrator elsewhere may hide an item at any moment,
 * and a stale "still waiting" list is the one thing this read-only page must
 * not become. Refetch-on-focus (React Query's default) also stays on for the
 * same reason.
 */
const STALE_TIME_MS = 15_000;

/** Every supplement currently awaiting a moderation decision. */
export function useSupplementsQueue() {
  return useQuery<SupplementQueueItem[]>({
    queryKey: supplementsQueueKeys.lists(),
    queryFn: fetchSupplementsQueue,
    staleTime: STALE_TIME_MS,
  });
}
