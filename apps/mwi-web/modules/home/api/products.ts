"use client";

import { useQuery } from "@tanstack/react-query";

import type { Product } from "@/components/ProductCard";
import {
  catalogueKeys,
  fetchBestsellers,
  fetchProducts,
  toCardProducts,
  type BestsellerQuery,
  type ProductQuery,
} from "@/modules/catalogue";

/*
 * The home rails, each one catalogue read mapped into the `Product` shape the
 * rails already render. The keys are the catalogue's own, so a rail and any
 * other surface asking the same question share one request.
 */

/** Listings move with price and stock during the day. */
const RAIL_STALE_MS = 60 * 1000;

/** How many cards a scrolling rail asks for. */
const RAIL_SIZE = 10;

/** D8: any discounted, in-stock product, biggest cut first; five across. */
const SALE_QUERY: ProductQuery = {
  on_sale: true,
  ordering: "discount",
  page_size: 5,
};

const BESTSELLER_QUERY: BestsellerQuery = { limit: RAIL_SIZE };

/** Most viewed over the last 30 days: stands in until anything has sold. */
const MOST_VIEWED_QUERY: ProductQuery = {
  ordering: "popular",
  page_size: RAIL_SIZE,
};

function useRail(query: ProductQuery, enabled = true) {
  return useQuery({
    queryKey: catalogueKeys.productList(query),
    queryFn: () => fetchProducts(query),
    select: (page): Product[] => toCardProducts(page.rows),
    staleTime: RAIL_STALE_MS,
    enabled,
  });
}

export function useSaleProducts() {
  return useRail(SALE_QUERY);
}

/**
 * Bestsellers by units sold. A new store has none — the list is `[]` until
 * orders arrive — so the most-viewed listing fills the rail until then.
 */
export function usePopularProducts() {
  const bestsellers = useQuery({
    queryKey: catalogueKeys.bestsellers(BESTSELLER_QUERY),
    queryFn: () => fetchBestsellers(BESTSELLER_QUERY),
    select: toCardProducts,
    staleTime: RAIL_STALE_MS,
  });

  const noSales = bestsellers.isSuccess && bestsellers.data.length === 0;
  const mostViewed = useRail(MOST_VIEWED_QUERY, noSales);

  return noSales ? mostViewed : bestsellers;
}

/**
 * The home category rail for the selected tab's catalogue scope (D2). A tab
 * with no scope has no backend category behind it and shows an empty rail.
 */
export function useCategoryProducts(
  scope: Pick<ProductQuery, "category" | "brands"> | undefined,
) {
  return useRail({ ...scope, page_size: RAIL_SIZE }, Boolean(scope?.category));
}
