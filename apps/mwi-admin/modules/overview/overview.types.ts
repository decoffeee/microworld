/**
 * What the overview holds.
 *
 * `TileCount` is one figure and its own load state — each tile loads and
 * fails on its own, so one slow endpoint never blanks the rest.
 */

export interface TileCount {
  value: number;
  isPending: boolean;
  isError: boolean;
  refetch: () => void;
}

export interface OverviewCounts {
  draftProducts: TileCount;
  lowStockVariants: TileCount;
  liveCampaigns: TileCount;
  /** Context under the live-deals figure. */
  scheduledCampaigns: TileCount;
  /** Live collections + live hero slides. */
  storefrontLive: TileCount;
  liveCollections: number;
  liveSlides: number;
}

/** One row of the "Needs attention" list — a sentence and where to fix it. */
export interface AttentionItem {
  key: string;
  label: string;
  reason: string;
  href: string;
}

export interface AttentionList {
  items: AttentionItem[];
  isPending: boolean;
  isError: boolean;
  refetch: () => void;
}
