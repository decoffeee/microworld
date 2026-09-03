"use client";

import { useQuery } from "@tanstack/react-query";
import { createQueryKeys, useAppMutation } from "@peppermint/admin";
import type { QueryParams } from "@peppermint/admin";

import {
  archiveWatch,
  duplicateWatch,
  fetchWatch,
  fetchWatches,
  pauseWatch,
  previewQuery,
  restoreWatch,
  resumeWatch,
  searchEntities,
} from "./watches.api";
import { ENTITY_SEARCH_MIN, STALE_TIME_MS } from "./watches.constants";
import type {
  WatchDetail,
  WatchListParams,
  WatchQuery,
  WatchScope,
  WatchStatus,
} from "./watches.types";

/**
 * Query keys, the endpoint's parameter names, and every read and write.
 *
 * Array-form keys from the framework factory, so `watchKeys.all` invalidates
 * every list and detail variant at once — see `usage-doc/admin/primitives.md`.
 *
 * The mutations all invalidate `watchKeys.all` rather than just the lists: the
 * five verbs change `status` and `history`, both of which the view page is
 * showing while the operator presses the button.
 */
export const watchKeys = createQueryKeys("watches");
export const entityKeys = createQueryKeys("entities");

/**
 * The sort fields the endpoint accepts, keyed by the column that offers them.
 *
 * The table sends a column's accessor — `health.items7d` — and the endpoint
 * takes `items7d`. Translating here rather than flattening the row keeps the
 * column pointing at the value it renders, and an unlisted field falls back to
 * the default ordering instead of being sent verbatim and ignored.
 */
const ORDERING_FIELDS: Record<string, string> = {
  name: "name",
  "health.items7d": "items7d",
  "health.lastCollectedAt": "lastCollectedAt",
};

/**
 * Translates `DataTableWrapper`'s generic query params into the endpoint's own.
 *
 * The shell's store speaks `{ page, pageSize, search, sort, filters }`, where
 * `filters` is an untyped bag keyed by column. This is the one place that knows
 * which keys the watches endpoint accepts, so a typo in a column `key` fails
 * here rather than reaching the server verbatim.
 *
 * Only the primary sort is sent. The endpoint takes one DRF `ordering` value,
 * and a second key silently ignored is worse than a second key refused.
 */
export function toWatchListParams(params?: QueryParams): WatchListParams {
  const filters = params?.filters ?? {};
  const read = <T extends string>(key: string): T | undefined => {
    const value = filters[key];
    return typeof value === "string" && value.length > 0
      ? (value as T)
      : undefined;
  };

  const primary = params?.sort?.[0];
  const field = primary ? ORDERING_FIELDS[primary.field] : undefined;
  const ordering = field
    ? `${primary?.direction === "desc" ? "-" : ""}${field}`
    : // Active first, then alphabetical — a watch list is read to find one.
      "status,name";

  return {
    page: params?.page ?? 1,
    pageSize: params?.pageSize ?? 20,
    search: params?.search ?? "",
    ordering,
    status: read<WatchStatus>("status"),
    kind: read<WatchListParams["kind"] & string>("kind"),
  };
}

/**
 * The list. Handed to `DataTableShell` as its `queryGetFn`, so the shell owns
 * paging, debouncing and the query key — this only maps and fetches.
 */
export async function fetchWatchesPage(params?: QueryParams) {
  return fetchWatches(toWatchListParams(params));
}

/** One watch, everything the view and edit pages read. */
export function useWatch(id: string) {
  return useQuery<WatchDetail>({
    queryKey: watchKeys.detail(id),
    queryFn: () => fetchWatch(id),
    // A watch that was just paused or archived must be re-read rather than
    // served from cache — the status moved underneath the page.
    staleTime: 0,
    retry: false,
  });
}

/**
 * Every watch a story could belong to, as `{ value, label }`.
 *
 * **Exported for Stories**, which filters by watch and has to label the id in
 * its deep link without knowing anything else about a watch. Archived watches
 * are included: a story collected under one still exists and still has to say
 * whose it was.
 */
export function useWatchOptions() {
  return useQuery({
    queryKey: watchKeys.list({ options: true }),
    queryFn: async () => {
      const { rows } = await fetchWatches({
        page: 1,
        pageSize: 100,
        search: "",
        ordering: "status,name",
      });
      return rows.map((watch) => ({ value: watch.id, label: watch.name }));
    },
    // Watch names change by the month. Five minutes of staleness costs nothing
    // and saves a request on every story page.
    staleTime: 5 * 60_000,
  });
}

/**
 * The form's entity lookup.
 *
 * Silent under two characters: every entity matches one letter, so a one-letter
 * request is a full table scan that answers nothing.
 */
export function useEntitySearch(q: string) {
  const term = q.trim();
  return useQuery({
    queryKey: entityKeys.list({ q: term }),
    queryFn: () => searchEntities(term),
    enabled: term.length >= ENTITY_SEARCH_MIN,
    staleTime: STALE_TIME_MS,
  });
}

// ---------------------------------------------------------------------------
// Mutations
//
// Every success message is in the operator's words and says what changed, not
// that a request succeeded. Failures always notify — `useAppMutation` has no
// silent-error mode.
// ---------------------------------------------------------------------------

/**
 * Create and update are **not** here on purpose.
 *
 * They are the form's submit, and `FormWrapper.finalSubmitFn` already owns that
 * path: a rejected submit shows a red notification and marks the step in error.
 * Routing it through `useAppMutation` as well — which always notifies on failure
 * and has no silent mode — would tell the operator the same thing twice, once in
 * each of two toasts. So the form pages call `createWatch` / `updateWatch`
 * directly, invalidate `watchKeys.all` themselves, and announce their own
 * success. The five verbs below are event-handler mutations with no form around
 * them, which is exactly what `useAppMutation` is for.
 */

export function usePauseWatch() {
  return useAppMutation({
    mutationFn: (id: string) => pauseWatch(id),
    successMessage: "Paused. Collection stops until you resume it.",
    invalidateKeys: [watchKeys.all],
  });
}

export function useResumeWatch() {
  return useAppMutation({
    mutationFn: (id: string) => resumeWatch(id),
    successMessage: "Resumed. Collecting again from the next run.",
    invalidateKeys: [watchKeys.all],
  });
}

export function useArchiveWatch() {
  return useAppMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      archiveWatch(id, reason),
    successMessage: "Archived. Everything it collected is kept.",
    invalidateKeys: [watchKeys.all],
  });
}

export function useRestoreWatch() {
  return useAppMutation({
    mutationFn: (id: string) => restoreWatch(id),
    successMessage:
      "Restored, and paused. Resume it when you want it collecting.",
    invalidateKeys: [watchKeys.all],
  });
}

export function useDuplicateWatch() {
  return useAppMutation({
    mutationFn: (id: string) => duplicateWatch(id),
    successMessage: "Duplicated, and paused so it does not double-count.",
    invalidateKeys: [watchKeys.all],
  });
}

/**
 * The query preview.
 *
 * A plain `useMutation`, not `useAppMutation`: this is an explicit act with its
 * own panel showing the result, and a success toast on top of a panel that just
 * filled in is a second announcement of the same thing. Failure still shows —
 * the panel has a failed state of its own.
 */
export function usePreviewQuery() {
  return useAppMutation({
    mutationFn: ({ query, scope }: { query: WatchQuery; scope: WatchScope }) =>
      previewQuery(query, scope),
  });
}
