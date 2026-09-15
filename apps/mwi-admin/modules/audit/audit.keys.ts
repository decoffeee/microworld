import { createQueryKeys } from "@peppermint/admin";

/**
 * Two factories, array form only. `auditEventKeys.lists()` is what the list
 * page's `DataTableShell` keys its table on (it takes a flat `string[]`, not
 * a params object — same constraint `catalogue/stock`'s ledger works around)
 * and `.detail(id)` is the event view. `auditFacetsKeys` is deliberately
 * separate from `auditEventKeys`: the facets query needs its own long
 * `staleTime` and must never be invalidated by anything that touches the
 * event list — there is nothing to write here that would ever need to.
 */
export const auditEventKeys = createQueryKeys("audit-events");
export const auditFacetsKeys = createQueryKeys("audit-facets");
