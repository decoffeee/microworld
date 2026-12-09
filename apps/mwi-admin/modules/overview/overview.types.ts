/**
 * The dashboard's own shapes.
 *
 * None of these is a wire type. **There is no analytics endpoint** — every
 * figure here is `meta.count` from a filtered list query with `?page_size=1`.
 * So these types describe what this page *computes*.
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

/** The counts behind the catalogue tiles. */
export interface OverviewCounts {
  draftProducts: TileCount;
  lowStockVariants: TileCount;
}
