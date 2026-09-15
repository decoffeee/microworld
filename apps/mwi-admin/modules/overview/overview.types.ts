import type { DayOrders } from "@/components";

/**
 * The dashboard's own shapes.
 *
 * None of these is a wire type. **There is no analytics endpoint** — every
 * figure here is `meta.count` from a filtered list query with `?page_size=1`,
 * or is derived from one page of rows the operator's screen already needed. So
 * these types describe what this page *computes*, and nothing in them will
 * change at the Phase 10 cutover.
 */

/** One tile's figure, or the reason there isn't one. */
export interface TileCount {
  value: number;
  /** True while the count is being taken. */
  isPending: boolean;
  /** True when the query failed — the tile shows a retry, the others render. */
  isError: boolean;
  refetch: () => void;
}

/**
 * The counts behind the four tiles.
 *
 * `ordersNeedingAction` is **three counts summed**, not one query: the queue's
 * `?status=` takes a single value, so pending, confirmed and processing are
 * three round trips. That is the honest cost of the filter the contract
 * provides, and three `?page_size=1` requests are still cheaper than one page
 * of rows.
 */
export interface OverviewCounts {
  ordersNeedingAction: TileCount;
  ordersUnsettled: TileCount;
  lowStockVariants: TileCount;
  reviewsWaiting: TileCount;
}

/** The chart's window, already bucketed by day. */
export interface OrderVolume {
  days: DayOrders[];
  /** How many orders the window actually covered — the chart's own caveat. */
  sampled: number;
  /** True when the window was truncated by the page size. See `useOrderVolume`. */
  truncated: boolean;
}
