import { api } from "@/lib/api";
import type { ApiResponse } from "@/lib/api";
import { isPageOutOfRange, listParams, toQuery } from "@/lib/pagination";

import { auditErrorStatus } from "./audit.constants";
import type {
  AuditEvent,
  AuditEventQueryFilters,
  AuditFacets,
} from "./audit.types";

/**
 * The `audit` module's API layer.
 *
 * Real signatures over real requests, the `api.*` call each one makes named in
 * its own docblock (`audit` §"Endpoints" — base path `/api/v1/audit/`).
 */

/**
 * `GET /audit/events/` — paginated, newest first by default.
 *
 * `filters` is sent **verbatim** — every key here is already the parameter
 * name `audit` §Filters documents (`app`, `action`, `entity_type`,
 * `actor_type`, `actor_id`, `entity_id`, `success`, `search`, `date_from`,
 * `date_to`, `fiscal_year`, `order`), built by `audit.utils.ts`'s
 * `buildAuditQueryFilters`. An out-of-range `?page=` is a plain `NOT_FOUND`
 * (404) — DRF paginator behaviour, not a real error — so this layer is where
 * that is translated to an empty page, the same rule `catalogue/stock` uses.
 */
export async function listAuditEvents(input: {
  page?: number;
  pageSize?: number;
  filters?: AuditEventQueryFilters;
}): Promise<{ rows: AuditEvent[]; total: number }> {
  const params = listParams({
    page: input.page,
    pageSize: input.pageSize,
    filters: { ...input.filters },
  });
  try {
    const response = (await api.get<AuditEvent[]>("/audit/events/", {
      params: toQuery(params),
    })) as ApiResponse<AuditEvent[]>;
    return { rows: response.data ?? [], total: response.meta?.count ?? 0 };
  } catch (error) {
    if (isPageOutOfRange(auditErrorStatus(error), input.page)) {
      return { rows: [], total: 0 };
    }
    throw error;
  }
}

/**
 * `GET /audit/events/<id>/`
 *
 * A missing event is `AUDIT_EVENT_NOT_FOUND` (404) — a specific code, not the
 * generic `NOT_FOUND` (`audit` §"Deviations from the global conventions").
 */
export async function getAuditEvent(id: string): Promise<AuditEvent> {
  const { data } = await api.get<AuditEvent>(`/audit/events/${id}/`);
  return data;
}

/**
 * `GET /audit/events/facets/` — one object, **not paginated**, not a list, and
 * a call of its own rather than anything the event list returns.
 *
 * Drives every filter dropdown on the list page. `audit` §"The facets
 * endpoint drives every dropdown": cheap to call but not free — it scans
 * distinct values — so `audit.hooks.ts`'s `useAuditFacets` fetches it once
 * per screen load with a long `staleTime`, never per keystroke and never on
 * window focus.
 */
export async function getAuditFacets(): Promise<AuditFacets> {
  const { data } = await api.get<AuditFacets>("/audit/events/facets/");
  return data;
}
