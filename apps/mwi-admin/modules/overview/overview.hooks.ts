"use client";

import { useQuery } from "@tanstack/react-query";

import { listAuditEvents } from "@/modules/audit";
import { listLowStockVariants, listProducts } from "@/modules/catalogue";

import { STRIP_ROWS } from "./overview.constants";
import { overviewKeys } from "./overview.keys";
import type { OverviewCounts, TileCount } from "./overview.types";

/**
 * The dashboard's data layer — counts and strips.
 *
 * ## Every count is `meta.count` with `?page_size=1`
 *
 * There is no analytics endpoint. So a tile asks the list endpoint for **one
 * row** and reads the total off the envelope — `{ rows, total }` where `total`
 * *is* `meta.count`. **Never fetch full pages to count rows.**
 *
 * ## Every query fails on its own
 *
 * Each tile owns its own query. One broken count must not blank the others —
 * the operator has to be able to tell "nothing is low" from "we could not ask".
 */

/** The page-size-1 count call, used by every tile. */
const COUNT_PAGE = { page: 1, pageSize: 1 } as const;

export function useOverviewCounts(): OverviewCounts {
  const drafts = useQuery({
    queryKey: overviewKeys.list({ scope: "draft-products" }),
    queryFn: () =>
      listProducts({ ...COUNT_PAGE, filters: { status: "draft" } }),
  });

  const lowStock = useQuery({
    queryKey: overviewKeys.list({ scope: "low-stock" }),
    queryFn: () => listLowStockVariants(COUNT_PAGE),
  });

  return {
    draftProducts: fromOne(drafts),
    lowStockVariants: fromOne(lowStock),
  };
}

/** The first few low-stock variants, for the exception strip. */
export function useLowStockStrip() {
  return useQuery({
    queryKey: overviewKeys.list({ scope: "low-stock-strip" }),
    queryFn: () => listLowStockVariants({ page: 1, pageSize: STRIP_ROWS }),
  });
}

/** The newest few audit events. */
export function useAuditStrip() {
  return useQuery({
    queryKey: overviewKeys.list({ scope: "audit-strip" }),
    queryFn: () =>
      listAuditEvents({
        page: 1,
        pageSize: STRIP_ROWS,
        filters: { order: "desc" },
      }),
  });
}

type CountQuery = {
  data?: { total: number };
  isPending: boolean;
  isError: boolean;
  refetch: () => unknown;
};

function fromOne(query: CountQuery): TileCount {
  return {
    value: query.data?.total ?? 0,
    isPending: query.isPending,
    isError: query.isError,
    refetch: () => void query.refetch(),
  };
}
