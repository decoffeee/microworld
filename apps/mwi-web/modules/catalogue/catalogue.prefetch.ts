/**
 * Server-render prefetches for the catalogue.
 *
 * Each one uses **the same key and fetcher as its hook** in `catalogue.hooks.ts`
 * — that is the whole contract: the hook finds the server's answer in the cache
 * under its own key and renders it on the first pass. Change a hook's key and the
 * prefetch here changes with it.
 *
 * Server-only: they write into `lib/serverQueryClient`. A prefetch never throws;
 * a failed one is left for the browser to fetch.
 */

import type { QueryClient } from "@tanstack/react-query";

import * as catalogueApi from "./catalogue.api";
import { catalogueKeys } from "./catalogue.keys";
import type {
  BestsellerQuery,
  ProductCard,
  ProductDetailPublic,
  ProductQuery,
} from "./catalogue.types";

/** `useNavigation` — the raw departments; the hook builds the tree in `select`. */
export function prefetchNavigation(client: QueryClient) {
  return client.prefetchQuery({
    queryKey: catalogueKeys.navigation(),
    queryFn: catalogueApi.fetchNavigation,
  });
}

/** `useProducts` (and `useProductsWithFacets`, which adds `include_facets`). */
export function prefetchProducts(client: QueryClient, query: ProductQuery) {
  return client.prefetchQuery({
    queryKey: catalogueKeys.productList(query),
    queryFn: () => catalogueApi.fetchProducts(query),
  });
}

/** `useBestsellers`; returns the rows (or null on failure) for a fallback. */
export async function prefetchBestsellers(
  client: QueryClient,
  query: BestsellerQuery,
): Promise<ProductCard[] | null> {
  try {
    return await client.fetchQuery({
      queryKey: catalogueKeys.bestsellers(query),
      queryFn: () => catalogueApi.fetchBestsellers(query),
    });
  } catch {
    return null;
  }
}

/**
 * `useProductDetail`. **Throws** the API error, unlike the others: the product
 * page needs to tell a 404 (render not-found, with a real 404 status) from an
 * outage (leave it to the browser).
 */
export function fetchProductDetailOnServer(
  client: QueryClient,
  slug: string,
): Promise<ProductDetailPublic> {
  return client.fetchQuery({
    queryKey: catalogueKeys.productDetail(slug),
    queryFn: () => catalogueApi.fetchProductDetail(slug),
  });
}
