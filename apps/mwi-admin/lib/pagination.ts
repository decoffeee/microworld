/**
 * Paging against this backend, and the three ways it differs from what
 * `createResourceApi` assumes.
 *
 * `@peppermint/admin`'s `ListParams` carries `page`, `pageSize`, `search` and
 * `ordering` as *framework* params and flattens `filters` alongside them. Those
 * names were chosen for a different API. Against Microworld:
 *
 * | `ListParams` | This backend | Consequence |
 * | ------------ | ------------ | ----------- |
 * | `page` | `?page=` | ✅ matches |
 * | `pageSize` | `?page_size=` | ❌ **silently ignored** — the server defaults to 20 |
 * | `search` | `?q=` on products/content/campaigns; `?search=` on audit | ❌ ignored, and **not one name** |
 * | `ordering` | `?ordering=` on the admin product list only (inventory 1.3.0), sent through `filters` | ❌ ignored as a framework param |
 *
 * The `pageSize` mismatch is the dangerous one, because nothing fails: the
 * request succeeds, returns 20 rows, and a "50 per page" control appears not to
 * work. So **page size goes through `filters`**, which is passed through
 * verbatim, and `listParams()` below is the one place that knows it.
 *
 * Adding the mapping to `@peppermint/admin` would be the other answer, and the
 * better one if a second app ever needs it. It is a package public-API change —
 * Tier 2 in its own right — and this app is the only consumer today.
 */

import type { ListParams } from "@peppermint/admin";

/** `core-INTEGRATION.md` §3. Both are project-wide, not per endpoint. */
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export interface PageRequest {
  page?: number;
  pageSize?: number;
  /** Resource-specific filters, passed through as query params verbatim. */
  filters?: Record<string, unknown>;
}

/**
 * Builds the `ListParams` this backend actually understands.
 *
 * `page` stays a framework param; **everything else becomes a filter**, because
 * filters are the only part of `ListParams` that reaches the wire unrenamed.
 *
 * `page_size` is **not clamped here.** `core-INTEGRATION.md` §3 is explicit that
 * an over-maximum value is *"clamped, not rejected"* by the shared paginator —
 * `?page_size=500` returns 100 rows and a 200 — and it adds: *"Do not guard
 * against it client-side."* Clamping here would hide that the server decides,
 * and would mean two places knew the maximum. `MAX_PAGE_SIZE` above is exported
 * for a page-size *picker's* options, not for a guard.
 */
export function listParams({
  page,
  pageSize,
  filters,
}: PageRequest): ListParams {
  return {
    page,
    filters: {
      ...filters,
      ...(pageSize === undefined ? {} : { page_size: pageSize }),
    },
  };
}

/**
 * The page size the server actually used.
 *
 * `core-INTEGRATION.md` §3: *"do not infer from a 200 that you received the page
 * size you asked for; **read `meta.page_size`**."* A footer that prints the
 * requested size can therefore be wrong by a factor of five with no error
 * anywhere — so anything that shows "N per page" reads it from the response.
 */
export function resolvePageSize(metaPageSize: number | undefined): number {
  return metaPageSize ?? DEFAULT_PAGE_SIZE;
}

/**
 * Total pages, from the count and the size the server reported.
 *
 * Zero rows gives **1**, not 0 — a table showing "page 1 of 0" reads as broken
 * where an empty page 1 reads as empty, which is what it is.
 */
export function pageCount(total: number, pageSize: number): number {
  if (pageSize <= 0) return 1;
  return Math.max(1, Math.ceil(total / pageSize));
}

/**
 * Is this 404 an out-of-range page rather than a missing resource?
 *
 * > **An out-of-range `?page=` returns the generic `NOT_FOUND` (404), not an
 * > empty page** — DRF paginator behaviour (`inventory` §9).
 *
 * That is the single most misleading response in the whole contract, because
 * every way of reaching it is ordinary: a bookmarked page 4, a filter that
 * narrowed the result, a colleague deleting the rows you were looking at.
 * Treated as an error it renders a failure screen over a list that is merely
 * shorter than it was.
 *
 * So a list query that 404s **on a request carrying a `page` above 1** is an
 * empty page, and the table falls back to page 1. A 404 on page 1 is a real
 * missing resource — a bad base path, or a `<id>` that does not exist — and must
 * still surface as an error, or a typo in a route becomes an invisible blank
 * table.
 *
 * The page number is the whole discriminator. There is nothing in the response
 * to tell the two apart: `NOT_FOUND` with `details: {}` is all either sends.
 */
export function isPageOutOfRange(
  status: number | undefined,
  page: number | undefined,
): boolean {
  return status === 404 && (page ?? 1) > 1;
}

/**
 * A `ListParams` flattened into the query object the wire wants.
 *
 * `createResourceApi` does this internally with a private `toQuery` that the
 * package does not export, and **every list docblock in this app's `*.api.ts`
 * files calls it by that name** — so it exists here, once, rather than being
 * re-improvised in each of eleven files during the cutover.
 *
 * Two jobs, both load-bearing:
 *
 * 1. **`filters` is flattened up.** `{ page: 2, filters: { status: "x" } }`
 *    becomes `{ page: 2, status: "x" }`. A nested object would be serialised as
 *    `filters[status]=x` and the backend would ignore it.
 * 2. **`null` and `undefined` are dropped.** An unset filter must be absent,
 *    not sent empty — `?status=` is a *value* to DRF, and on the customer list
 *    an unrecognised one silently means "all", which reads as a broken filter
 *    rather than an error.
 */
export function toQuery(params: ListParams): Record<string, unknown> {
  const { filters, ...rest } = params;
  const merged: Record<string, unknown> = { ...rest, ...filters };

  for (const key of Object.keys(merged)) {
    if (merged[key] === null || merged[key] === undefined) delete merged[key];
  }

  return merged;
}
