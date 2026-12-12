"use client";

import { useQuery } from "@tanstack/react-query";

import type { Product } from "@/components/ProductCard";
import {
  catalogueKeys,
  fetchBestsellers,
  fetchProducts,
  toCardProducts,
  type ProductQuery,
} from "@/modules/catalogue";

import { BESTSELLER_QUERY, MOST_VIEWED_QUERY, SALE_QUERY } from "./rails";

/*
 * The home rails, each one catalogue read mapped into the `Product` shape the
 * rails already render. The keys are the catalogue's own, so a rail and any
 * other surface asking the same question share one request.
 */

/** Listings move with price and stock during the day. */
const RAIL_STALE_MS = 60 * 1000;

function useRail(query: ProductQuery, enabled = true) {
  return useQuery({
    queryKey: catalogueKeys.productList(query),
    queryFn: () => fetchProducts(query),
    select: (page): Product[] => toCardProducts(page.rows),
    staleTime: RAIL_STALE_MS,
    enabled,
  });
}

/** The discount rail — the deals strip's stand-in while no campaign is live. */
export function useSaleProducts(enabled = true) {
  return useRail(SALE_QUERY, enabled);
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
