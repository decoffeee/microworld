"use client";

import { useQueries, useQuery } from "@tanstack/react-query";

import type { DayOrders } from "@/components";
import { nepalDay } from "@/lib/bs";
import { listAuditEvents } from "@/modules/audit";
import { listLowStockVariants } from "@/modules/catalogue";
import {
  listOrders,
  type OrderAdminRow,
  type OrderStatus,
} from "@/modules/orders";
import { listReviews } from "@/modules/reviews";

import {
  ACTIONABLE_STATUSES,
  STRIP_ROWS,
  VOLUME_DAYS,
  VOLUME_SAMPLE_SIZE,
} from "./overview.constants";
import { overviewKeys } from "./overview.keys";
import type { OrderVolume, OverviewCounts, TileCount } from "./overview.types";

/**
 * The dashboard's data layer — four counts, one window, three strips.
 *
 * ## Every count is `meta.count` with `?page_size=1`
 *
 * There is no analytics endpoint. So a tile asks the list endpoint for **one
 * row** and reads the total off the envelope. `listOrders` and its siblings
 * already return `{ rows, total }` where `total` *is* `meta.count`, so the
 * composition needs nothing new — and `pageSize: 1` means a count costs one row
 * of transfer rather than a page of twenty.
 *
 * **Never fetch full pages to count rows.** The one place this page reads rows
 * at all is `useOrderVolume`, which needs `placed_at` per order and says so.
 *
 * ## Every query fails on its own
 *
 * Each tile owns its own query, not a slice of one combined request. One slow
 * or broken count must not blank the other three — a dashboard where a single
 * failure hides the low-stock figure is worse than no dashboard, because the
 * operator cannot tell the difference between "nothing is low" and "we could
 * not ask".
 */

/** The page-size-1 count call, used by every tile. */
const COUNT_PAGE = { page: 1, pageSize: 1 } as const;

export function useOverviewCounts(): OverviewCounts {
  /**
   * Orders needing action — **three queries, summed.**
   *
   * `?status=` takes one value (`orders` §"Filters"), so there is no single
   * request for "pending or confirmed or processing". `useQueries` runs the
   * three together and the tile is pending until all three land: a partial sum
   * displayed as a total would be a wrong number shown confidently, which is
   * the one thing a dashboard must not do.
   */
  const actionable = useQueries({
    queries: ACTIONABLE_STATUSES.map((status) => ({
      queryKey: overviewKeys.list({ scope: "orders", status }),
      queryFn: () => listOrders(1, 1, { status }),
    })),
  });

  const unsettled = useQueries({
    queries: (["unpaid", "partial"] as const).map((paymentStatus) => ({
      queryKey: overviewKeys.list({ scope: "payment", paymentStatus }),
      queryFn: () => listOrders(1, 1, { payment_status: paymentStatus }),
    })),
  });

  const lowStock = useQuery({
    queryKey: overviewKeys.list({ scope: "low-stock" }),
    queryFn: () => listLowStockVariants(COUNT_PAGE),
  });

  const reviews = useQuery({
    queryKey: overviewKeys.list({ scope: "reviews" }),
    queryFn: () => listReviews({ ...COUNT_PAGE, status: "pending" }),
  });

  return {
    ordersNeedingAction: fromMany(actionable),
    ordersUnsettled: fromMany(unsettled),
    lowStockVariants: fromOne(lowStock),
    reviewsWaiting: fromOne(reviews),
  };
}

/**
 * Thirty days of orders, bucketed from one page of the newest rows.
 *
 * The queue has **no date filter and no aggregate** (`orders` §"Filters":
 * status, payment status, `?q=`, page, page size — nothing else). So the only
 * way to a per-day chart is to read the newest orders and bucket them by
 * `placed_at` here.
 *
 * That makes this the one query on the page that fetches rows, and it is capped
 * at `VOLUME_SAMPLE_SIZE`. When the cap is hit the window is **truncated, not
 * empty** — and the chart says so, because thirty columns with a flat left-hand
 * side is indistinguishable from thirty quiet days, and a busy shop would read
 * its own success as a slump.
 */
export function useOrderVolume() {
  const query = useQuery({
    queryKey: overviewKeys.list({ scope: "volume" }),
    queryFn: () => listOrders(1, VOLUME_SAMPLE_SIZE, {}),
  });

  const volume: OrderVolume | undefined = query.data
    ? bucketByDay(query.data.rows, query.data.total)
    : undefined;

  return { ...query, volume };
}

/** The newest few low-stock variants, for the exception strip. */
export function useLowStockStrip() {
  return useQuery({
    queryKey: overviewKeys.list({ scope: "low-stock-strip" }),
    queryFn: () => listLowStockVariants({ page: 1, pageSize: STRIP_ROWS }),
  });
}

/** The oldest few waiting reviews — oldest first is the queue's own order. */
export function useModerationStrip() {
  return useQuery({
    queryKey: overviewKeys.list({ scope: "reviews-strip" }),
    queryFn: () =>
      listReviews({ page: 1, pageSize: STRIP_ROWS, status: "pending" }),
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

// ─── Shaping ─────────────────────────────────────────────────────────────────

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

/**
 * Several counts as one tile.
 *
 * Pending if **any** is pending and errored if **any** errored, because a sum
 * missing one of its parts is not a smaller sum — it is a wrong number. Retry
 * refetches all of them; retrying only the failed one would leave the tile
 * mixing a fresh count with two stale ones.
 */
function fromMany(queries: CountQuery[]): TileCount {
  return {
    value: queries.reduce((sum, query) => sum + (query.data?.total ?? 0), 0),
    isPending: queries.some((query) => query.isPending),
    isError: queries.some((query) => query.isError),
    refetch: () => queries.forEach((query) => void query.refetch()),
  };
}

/**
 * One page of orders → thirty days of three-way counts.
 *
 * Every day in the window gets a row, including the ones with no orders: a
 * chart that skips empty days draws thirty columns over a window longer than
 * thirty days and silently rescales the axis.
 *
 * The split is the same three groups `DayOrders` documents — delivered, still
 * open, and fell through — because eight statuses in a column this tall would
 * be eight bands nobody can tell apart.
 */
function bucketByDay(rows: OrderAdminRow[], total: number): OrderVolume {
  const byDate = new Map<string, DayOrders>();

  /**
   * The window, in **Nepal** days — and the buckets are keyed the same way the
   * rows are.
   *
   * `placed_at.slice(0, 10)` would be wrong, and invisibly so: an order placed
   * at `2026-09-15T20:30:00Z` is already 02:15 on the 16th in Kathmandu, so
   * every Nepali evening — which is most of a shop's takings — would land in
   * the previous day's column. `nepalDay` is the same conversion `audit` uses
   * for its NPT calendar-day filters.
   */
  const dayMs = 24 * 60 * 60 * 1000;
  const now = Date.now();

  for (let back = VOLUME_DAYS - 1; back >= 0; back -= 1) {
    const key = nepalDay(new Date(now - back * dayMs).toISOString());
    byDate.set(key, { date: key, fellThrough: 0, open: 0, delivered: 0 });
  }

  for (const row of rows) {
    const day = byDate.get(nepalDay(row.placed_at));
    if (!day) continue; // Older than the window.
    day[groupOf(row.status)] += 1;
  }

  return {
    days: [...byDate.values()],
    sampled: rows.length,
    truncated: total > rows.length,
  };
}

function groupOf(status: OrderStatus): "fellThrough" | "open" | "delivered" {
  if (status === "cancelled" || status === "returned") return "fellThrough";
  if (status === "delivered") return "delivered";
  return "open";
}
