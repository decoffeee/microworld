"use client";

import { useQuery } from "@tanstack/react-query";
import { createQueryKeys } from "@peppermint/admin";
import type { QueryParams } from "@peppermint/admin";

import { fetchScanQueue } from "./scanning-queue.api";
import type { ScanQueueListParams } from "./scanning-queue.types";

/**
 * Query keys and the reads behind the page.
 *
 * Array-form keys from the framework factory, so `scanQueueKeys.lists()`
 * invalidates every variant at once — see `usage-doc/admin/primitives.md`.
 */
export const scanQueueKeys = createQueryKeys("scan-queue");

/**
 * Translates `DataTableShell`'s generic query params into the endpoint's own.
 *
 * There is only one input worth naming here — search — because this queue
 * carries no column filters and no tabs: its entire membership rule
 * (`is_safe = false`) lives on the server, not in a client-adjustable filter.
 */
export function toScanQueueListParams(
  params?: QueryParams,
): ScanQueueListParams {
  return {
    page: params?.page ?? 1,
    pageSize: params?.pageSize ?? 20,
    search: params?.search ?? "",
  };
}

/**
 * The scanning queue. Handed to `DataTableShell` as its `queryGetFn`, so the
 * shell owns paging, debouncing, and the query key — this only maps and
 * fetches.
 */
export async function fetchScanQueuePage(params?: QueryParams) {
  return fetchScanQueue(toScanQueueListParams(params));
}

/** How long the banner's summary figures may be shown before a refetch. */
const SUMMARY_STALE_TIME_MS = 30_000;

/**
 * The count and the longest wait, for the banner above the table.
 *
 * A second, small read rather than reaching into the shell's own query state:
 * `DataTableShell` pages and searches, so its in-hand row count is the current
 * page's, not the queue's. The banner's claim — "N files … the oldest has
 * waited M days" — has to describe the whole queue regardless of which page
 * is open, so it asks for one unpaged page (the fixture/endpoint both cap out
 * well under a thousand rows for this queue) and reduces it locally.
 */
export function useScanQueueSummary() {
  return useQuery({
    queryKey: scanQueueKeys.list({ scope: "summary" }),
    queryFn: () => fetchScanQueue({ page: 1, pageSize: 500, search: "" }),
    select: (result) => ({
      total: result.total,
      oldestWaitingDays: result.rows.reduce(
        (max, row) => Math.max(max, row.waitingDays),
        0,
      ),
    }),
    staleTime: SUMMARY_STALE_TIME_MS,
  });
}
