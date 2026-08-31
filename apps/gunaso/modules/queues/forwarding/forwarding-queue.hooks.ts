"use client";

import { createQueryKeys } from "@peppermint/admin";
import type { QueryParams } from "@peppermint/admin";

import { fetchForwardingEvents } from "./forwarding-queue.api";
import type {
  ForwardingEventListParams,
  ForwardingEventState,
  ForwardingQueueView,
} from "./forwarding-queue.types";

/**
 * Query keys for the one read behind the page.
 *
 * Array-form keys from the framework factory, so `forwardingQueueKeys.lists()`
 * invalidates every view/filter variant at once — see
 * `usage-doc/admin/primitives.md`.
 */
export const forwardingQueueKeys = createQueryKeys("forwarding-queue");

/**
 * Translates `DataTableShell`'s generic query params into the endpoint's own.
 *
 * The shell's store speaks `{ page, pageSize, search, sort, filters }`, where
 * `filters` is an untyped bag keyed by column. This is the one place that
 * knows which keys the forwarding endpoint accepts — a typo in a column `key`
 * or a tab `filter` fails here rather than being sent to the server verbatim.
 *
 * `view` (the tab) and `state` (the column filter) are deliberately separate
 * parameters, never merged into one — see `forwarding-queue.types.ts`.
 */
export function toForwardingEventListParams(
  params?: QueryParams,
): ForwardingEventListParams {
  const filters = params?.filters ?? {};
  const view = filters.view;
  const state = filters.state;

  return {
    page: params?.page ?? 1,
    pageSize: params?.pageSize ?? 20,
    search: params?.search ?? "",
    view:
      typeof view === "string" && view.length > 0
        ? (view as ForwardingQueueView)
        : undefined,
    state:
      typeof state === "string" && state.length > 0
        ? (state as ForwardingEventState)
        : undefined,
  };
}

/**
 * The queue list. Handed to `DataTableShell` as its `queryGetFn`, so the shell
 * owns paging, debouncing, and the query key — this only maps and fetches.
 */
export async function fetchForwardingEventsPage(params?: QueryParams) {
  return fetchForwardingEvents(toForwardingEventListParams(params));
}
