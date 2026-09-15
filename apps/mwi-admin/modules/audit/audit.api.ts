import { isPageOutOfRange, listParams } from "@/lib/pagination";

import { auditErrorStatus } from "./audit.constants";
import * as fixtures from "./audit.fixtures";
import type {
  AuditEvent,
  AuditEventQueryFilters,
  AuditFacets,
} from "./audit.types";

/**
 * The `audit` module's API layer — and its integration seam.
 *
 * Real signatures, stubbed bodies, the real `api.*` call in each docblock
 * (`audit` §"Endpoints" — base path `/api/v1/audit/`). **Delete
 * `audit.fixtures.ts` in the same commit that swaps these bodies** (Phase 10).
 */

/**
 * `GET /audit/events/` — paginated, newest first by default.
 *
 * ```ts
 * const { data, meta } = await api.get<AuditEvent[]>("/audit/events/", {
 *   params: listParams({ page, pageSize, filters }),
 * });
 * return { rows: data, total: meta.count };
 * ```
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
    return await fixtures.listAuditEvents(params);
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
 * ```ts
 * const { data } = await api.get<AuditEvent>(`/audit/events/${id}/`);
 * return data;
 * ```
 *
 * A missing event is `AUDIT_EVENT_NOT_FOUND` (404) — a specific code, not the
 * generic `NOT_FOUND` (`audit` §"Deviations from the global conventions").
 */
export async function getAuditEvent(id: string): Promise<AuditEvent> {
  return fixtures.getAuditEvent(id);
}

/**
 * `GET /audit/events/facets/` — one object, **not paginated**, not a list.
 *
 * ```ts
 * const { data } = await api.get<AuditFacets>("/audit/events/facets/");
 * return data;
 * ```
 *
 * Drives every filter dropdown on the list page. `audit` §"The facets
 * endpoint drives every dropdown": cheap to call but not free — it scans
 * distinct values — so `audit.hooks.ts`'s `useAuditFacets` fetches it once
 * per screen load with a long `staleTime`, never per keystroke and never on
 * window focus.
 */
export async function getAuditFacets(): Promise<AuditFacets> {
  return fixtures.getAuditFacets();
}
