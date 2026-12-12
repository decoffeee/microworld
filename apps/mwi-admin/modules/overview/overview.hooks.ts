"use client";

import { useQuery } from "@tanstack/react-query";

import { type CampaignState, listCampaigns } from "@/modules/campaigns";
import {
  listLowStockVariants,
  listProducts,
  type ProductStatus,
} from "@/modules/catalogue";
import { listCollections } from "@/modules/storefront/collections";
import { listHeroSlides } from "@/modules/storefront/hero";

import { ENDING_SOON_HOURS, STRIP_ROWS } from "./overview.constants";
import { overviewKeys } from "./overview.keys";
import type {
  AttentionItem,
  AttentionList,
  OverviewCounts,
  TileCount,
} from "./overview.types";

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
  const draftProducts = useProductCount("draft");
  const publishedProducts = useProductCount("published");
  const archivedProducts = useProductCount("archived");

  const lowStockVariants = useCount("low-stock", () =>
    listLowStockVariants(COUNT_PAGE),
  );

  const draftCampaigns = useCampaignCount("draft");
  const scheduledCampaigns = useCampaignCount("scheduled");
  const liveCampaigns = useCampaignCount("live");
  const endedCampaigns = useCampaignCount("ended");

  const collections = useLiveCollections();
  const slides = useHeroSlides();

  const liveCollections = (collections.data ?? []).filter((c) => c.is_live);
  const liveSlides = (slides.data?.rows ?? []).filter((s) => s.is_live);

  return {
    draftProducts,
    publishedProducts,
    archivedProducts,
    lowStockVariants,
    draftCampaigns,
    scheduledCampaigns,
    liveCampaigns,
    endedCampaigns,
    storefrontLive: {
      value: liveCollections.length + liveSlides.length,
      isPending: collections.isPending || slides.isPending,
      isError: collections.isError || slides.isError,
      refetch: () => {
        void collections.refetch();
        void slides.refetch();
      },
    },
    liveCollections: liveCollections.length,
    liveSlides: liveSlides.length,
  };
}

/**
 * What needs a person today, from three small reads.
 *
 * - a live campaign ending within 48 h (its deals stop showing);
 * - a live collection with nothing the storefront can show;
 * - a live hero slide whose product the storefront is not showing.
 *
 * Campaigns with dead deals are **not** listed: finding them needs every
 * campaign's item list. "Now" is read inside the query function, not in
 * render, so the list is as of its last fetch.
 */
export function useAttention(): AttentionList {
  const ending = useQuery({
    queryKey: overviewKeys.list({ scope: "campaigns-ending" }),
    queryFn: async () => {
      const { rows } = await listCampaigns({
        page: 1,
        pageSize: 100,
        filters: { state: "live" },
      });
      const horizon = Date.now() + ENDING_SOON_HOURS * 3_600_000;
      return rows.filter((row) => Date.parse(row.ends_at) <= horizon);
    },
  });
  const collections = useLiveCollections();
  const slides = useHeroSlides();

  const items: AttentionItem[] = [
    ...(ending.data ?? []).map((row) => ({
      key: `campaign-${row.id}`,
      label: row.name,
      reason: `Deal ends within ${ENDING_SOON_HOURS} hours`,
      href: `/campaigns/${row.id}`,
    })),
    ...(collections.data ?? [])
      .filter((row) => row.is_live && row.visible_item_count === 0)
      .map((row) => ({
        key: `collection-${row.id}`,
        label: row.card_title || row.label,
        reason: "Live, but none of its products is on the storefront",
        href: `/storefront/collections/${row.id}`,
      })),
    ...(slides.data?.rows ?? [])
      .filter((row) => row.is_live && !row.is_visible)
      .map((row) => ({
        key: `slide-${row.id}`,
        label: row.product.name,
        reason: "Live hero slide whose product is not shown",
        href: "/storefront/hero",
      })),
  ];

  return {
    items,
    isPending: ending.isPending || collections.isPending || slides.isPending,
    isError: ending.isError || collections.isError || slides.isError,
    refetch: () => {
      void ending.refetch();
      void collections.refetch();
      void slides.refetch();
    },
  };
}

/** Every collection — small by nature, and shared by the tile and the list. */
function useLiveCollections() {
  return useQuery({
    queryKey: overviewKeys.list({ scope: "collections" }),
    queryFn: async () =>
      (await listCollections({ page: 1, pageSize: 100 })).rows,
  });
}

/** Every hero slide (capped at 20) — shared by the tile and the list. */
function useHeroSlides() {
  return useQuery({
    queryKey: overviewKeys.list({ scope: "hero" }),
    queryFn: listHeroSlides,
  });
}

export function useLowStockStrip() {
  return useQuery({
    queryKey: overviewKeys.list({ scope: "low-stock-strip" }),
    queryFn: () => listLowStockVariants({ page: 1, pageSize: STRIP_ROWS }),
  });
}

/** One `page_size=1` count, under its own key, failing on its own. */
function useCount(
  scope: string,
  queryFn: () => Promise<{ total: number }>,
): TileCount {
  return fromOne(useQuery({ queryKey: overviewKeys.list({ scope }), queryFn }));
}

function useProductCount(status: ProductStatus): TileCount {
  return useCount(`${status}-products`, () =>
    listProducts({ ...COUNT_PAGE, filters: { status } }),
  );
}

function useCampaignCount(state: CampaignState): TileCount {
  return useCount(`campaigns-${state}`, () =>
    listCampaigns({ ...COUNT_PAGE, filters: { state } }),
  );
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
