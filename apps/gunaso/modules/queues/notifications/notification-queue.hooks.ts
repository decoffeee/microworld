"use client";

import { useQuery } from "@tanstack/react-query";
import { createQueryKeys } from "@peppermint/admin";
import type { QueryParams } from "@peppermint/admin";

import {
  fetchNotificationEvents,
  fetchNotificationSummary,
} from "./notification-queue.api";
import type { NotificationEventListParams } from "./notification-queue.types";

/**
 * Query keys and the two reads behind the page.
 *
 * Array-form keys from the framework factory, so `notificationQueueKeys.lists()`
 * invalidates every filter variant at once — see `usage-doc/admin/primitives.md`.
 * The summary is the "detail" of a single fixed thing (there is only ever one
 * summary), which is why it uses `detail("summary")` rather than a third shape.
 */
export const notificationQueueKeys = createQueryKeys("notification-queue");

/**
 * Translates `DataTableShell`'s generic query params into the endpoint's own.
 *
 * Search is scoped to the complaint's public ID only (`SEARCH_SCOPE_LABEL`) —
 * this queue has no title of its own to search, only the complaint each
 * request concerns.
 */
export function toNotificationEventListParams(
  params?: QueryParams,
): NotificationEventListParams {
  const filters = params?.filters ?? {};
  const state = filters.state;

  return {
    page: params?.page ?? 1,
    pageSize: params?.pageSize ?? 20,
    search: params?.search ?? "",
    state:
      typeof state === "string" && state.length > 0
        ? (state as NotificationEventListParams["state"])
        : undefined,
  };
}

/**
 * The notification queue list. Handed to `DataTableShell` as its
 * `queryGetFn`, so the shell owns paging, debouncing, and the query key —
 * this only maps and fetches.
 */
export async function fetchNotificationEventsPage(params?: QueryParams) {
  return fetchNotificationEvents(toNotificationEventListParams(params));
}

/**
 * How long a stat tile may be shown before it is refetched.
 *
 * A shift-long operations tile, same reasoning as the dashboard's — a minute
 * of staleness is well inside what "12 min ago" already discloses about
 * freshness.
 */
const STALE_TIME_MS = 60_000;

/** The three-tile summary. Fetched independently of the table so switching
 * table pages, filters, or search never refetches figures that have nothing
 * to do with them. */
export function useNotificationQueueSummary() {
  return useQuery({
    queryKey: notificationQueueKeys.detail("summary"),
    queryFn: fetchNotificationSummary,
    staleTime: STALE_TIME_MS,
  });
}
