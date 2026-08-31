"use client";

import { useQuery } from "@tanstack/react-query";
import { createQueryKeys } from "@peppermint/admin";
import type { QueryParams } from "@peppermint/admin";

import { fetchUnclassifiedQueue } from "./unclassified.api";
import type { UnclassifiedListParams } from "./unclassified.types";

/**
 * Query keys and the one read behind the page.
 *
 * Array-form keys from the framework factory, so `unclassifiedKeys.lists()`
 * invalidates every variant at once — see `usage-doc/admin/primitives.md`.
 */
export const unclassifiedKeys = createQueryKeys("unclassified");

/**
 * Translates `DataTableShell`'s generic query params into the endpoint's own.
 *
 * There is only one input worth naming here — search — because this queue
 * carries no column filters and no tabs (UC-004 defines none): its entire
 * membership rule lives on the server, not in a client-adjustable filter.
 */
export function toUnclassifiedListParams(
  params?: QueryParams,
): UnclassifiedListParams {
  return {
    page: params?.page ?? 1,
    pageSize: params?.pageSize ?? 20,
    search: params?.search ?? "",
  };
}

/**
 * The unclassified queue. Handed to `DataTableShell` as its `queryGetFn`, so
 * the shell owns paging, debouncing, and the query key — this only maps and
 * fetches.
 */
export async function fetchUnclassifiedPage(params?: QueryParams) {
  return fetchUnclassifiedQueue(toUnclassifiedListParams(params));
}

/** How long the subtitle's count may be shown before a refetch. */
const SUMMARY_STALE_TIME_MS = 30_000;

/**
 * The queue's total count, for the page subtitle.
 *
 * A second, small read rather than reaching into the shell's own query state
 * — `DataTableShell` pages and searches, so its in-hand row count is the
 * current page's, not the queue's. The subtitle's claim ("N registered
 * complaints…") has to describe the whole queue regardless of which page is
 * open, so this asks for one unpaged page and reads only `total` back —
 * mirrors `scanning-queue.hooks.ts`'s `useScanQueueSummary`.
 */
export function useUnclassifiedTotal() {
  return useQuery({
    queryKey: unclassifiedKeys.list({ scope: "summary" }),
    queryFn: () => fetchUnclassifiedQueue({ page: 1, pageSize: 1, search: "" }),
    select: (result) => result.total,
    staleTime: SUMMARY_STALE_TIME_MS,
  });
}
