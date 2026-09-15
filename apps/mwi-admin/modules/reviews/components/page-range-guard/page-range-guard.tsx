"use client";

import { useEffect } from "react";

import { useTableData, useTableStore } from "@peppermint/admin";

/**
 * Recovers from a translated out-of-range page.
 *
 * `reviews.api.ts` turns a real out-of-range `?page=` 404 into an empty,
 * zero-total response rather than an error (cross-cutting requirements →
 * Pagination; the same shared DRF paginator documented explicitly at
 * `inventory` §9). That is what stops `DataTableShell` from rendering a
 * failure screen, but it still leaves the table's own page number parked
 * somewhere with nothing on it — a stale bookmark, or a colleague
 * moderating the last review on the page being looked at.
 *
 * This is the other half. Rendered through `headerRight` so it sits inside
 * the shell's own `DataTableWrapper` context (`DataTableShell.md`,
 * "Context": `useTableStore`/`useTableData` "work inside the shell"), it
 * watches for exactly that shape — a page above 1 with nothing on it and a
 * total of zero — and returns the operator to page 1, where there is
 * something to see.
 *
 * A duplicate of `catalogue/stock/components/page-range-guard`, not an
 * import from it — every module owns its own copy of this component rather
 * than reaching across a module boundary for eleven generic lines; lifting
 * it into `@peppermint/admin` would be the better answer if a third module
 * needs it (Tier 2 in its own right).
 *
 * Renders nothing. It exists to run one effect.
 */
export function PageRangeGuard() {
  const useTable = useTableStore();
  const page = useTable((state) => state.page);
  const setPage = useTable((state) => state.setPage);
  const { isLoading, isFetching, rows, total } = useTableData();

  useEffect(() => {
    if (isLoading || isFetching) return;
    if (page > 1 && rows.length === 0 && total === 0) {
      setPage(1);
    }
  }, [isLoading, isFetching, page, rows.length, total, setPage]);

  return null;
}
