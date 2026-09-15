"use client";

import { useQuery } from "@tanstack/react-query";

import * as api from "./audit.api";
import { auditEventKeys, auditFacetsKeys } from "./audit.keys";

/**
 * The `audit` module's data layer.
 *
 * The list page's own paginated read is **not** wrapped in a hook here —
 * same reasoning as `catalogue/stock`'s `stock.hooks.ts`: `DataTableShell`'s
 * own `queryGetFn` already owns paging and the query key, so `audit.tsx`
 * calls `audit.api.ts` directly. What is here is the one unpaginated read
 * every filter control shares, and the single-event read for the view page.
 */

/**
 * `GET /audit/events/facets/` — fetched **once per screen load**, with a
 * long `staleTime` and no window-focus refetch. `audit` §"The facets
 * endpoint drives every dropdown": cheap to call but not free, since it
 * scans the log's distinct values — the opposite of something to call on
 * every keystroke.
 */
export function useAuditFacets() {
  return useQuery({
    queryKey: auditFacetsKeys.all,
    queryFn: () => api.getAuditFacets(),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
}

/** `GET /audit/events/<id>/` — the view page. */
export function useAuditEvent(id: string) {
  return useQuery({
    queryKey: auditEventKeys.detail(id),
    queryFn: () => api.getAuditEvent(id),
    enabled: Boolean(id),
  });
}
