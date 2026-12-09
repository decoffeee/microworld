"use client";

import { useMemo } from "react";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";

import type { BestsellerQuery, Facets, ProductQuery } from "./catalogue.types";
import * as catalogueApi from "./catalogue.api";
import { catalogueKeys } from "./catalogue.keys";
import { buildNavigation } from "./catalogue.utils";

/*
 * Every catalogue read in the app goes through these. No Mantine here — these are
 * data hooks, and the components that render their states own the presentation.
 *
 * The stale times are set against the throttle budget, not guessed. The public
 * endpoints share `storefront_read` at 120/min **per IP**, which every visitor
 * behind one NAT draws from together, and a single page load already costs three
 * calls (navigation + brands + a listing with facets) before the grid paints. So
 * the two that change on the order of days are cached for an hour, and the listing
 * — which must reflect a filter change immediately — is not cached beyond a normal
 * staleness window.
 */

/** Navigation and brands change when staff edit the taxonomy: rarely. */
const TAXONOMY_STALE_MS = 60 * 60 * 1000;
/** Listings reflect price and stock, which move during the day. */
const LISTING_STALE_MS = 60 * 1000;

/* -------------------------------------------------------------------------- */
/* Navigation and brands                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Departments with their category trees rebuilt.
 *
 * The tree is built in `select`, not in the component, so the work happens once per
 * fetch rather than on every render of a nav that re-renders on every route change.
 */
export function useNavigation() {
  return useQuery({
    queryKey: catalogueKeys.navigation(),
    queryFn: catalogueApi.fetchNavigation,
    select: buildNavigation,
    staleTime: TAXONOMY_STALE_MS,
    gcTime: TAXONOMY_STALE_MS,
  });
}

export function useBrands() {
  return useQuery({
    queryKey: catalogueKeys.brands(),
    queryFn: catalogueApi.fetchBrands,
    staleTime: TAXONOMY_STALE_MS,
    gcTime: TAXONOMY_STALE_MS,
  });
}

/* -------------------------------------------------------------------------- */
/* Listing                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * The one listing hook behind every grid and rail in the app.
 *
 * `keepPreviousData` is what makes paging and filtering feel like a store rather
 * than a form: without it, changing a filter blanks the grid to a skeleton and the
 * page height collapses, which on a long listing throws the shopper's scroll
 * position away. With it, the old rows stay put and dim while the new ones load.
 *
 * `enabled` exists for the surfaces that must not fire until they know what to ask
 * — a featured collection page before its slug resolves, for instance.
 */
export function useProducts(
  query: ProductQuery = {},
  options: { enabled?: boolean; staleTime?: number } = {},
) {
  return useQuery({
    queryKey: catalogueKeys.productList(query),
    queryFn: () => catalogueApi.fetchProducts(query),
    placeholderData: keepPreviousData,
    staleTime: options.staleTime ?? LISTING_STALE_MS,
    enabled: options.enabled ?? true,
  });
}

/**
 * The listing plus its facets, for the explore and collection shells.
 *
 * Returns the facets already narrowed, and — importantly — a flag saying whether
 * attribute facets are *available at all*, which is not the same as whether they
 * are empty. Attribute facets compute **only** when the listing is scoped by
 * `?category=` to a type-bound category, so a search-only listing legitimately has
 * none. The panel must render "choose a category to filter by specs" in that case
 * rather than an empty section that looks broken (open question #9).
 */
export function useProductsWithFacets(
  query: ProductQuery,
  options: { enabled?: boolean; staleTime?: number } = {},
) {
  const result = useProducts({ ...query, include_facets: true }, options);

  const facets = useMemo<Facets>(() => {
    const raw = result.data?.meta?.facets as Partial<Facets> | undefined;
    return {
      brands: raw?.brands ?? [],
      price: raw?.price ?? {},
      release_years: raw?.release_years ?? [],
      attributes: raw?.attributes ?? [],
    };
  }, [result.data?.meta?.facets]);

  return {
    ...result,
    facets,
    /**
     * Brand, price and release-year facets always compute; attributes need one
     * product type. This says which situation an empty attributes array
     * represents.
     */
    attributeFacetsPossible: Boolean(query.category),
  };
}

/**
 * The brands with products in one department, for the megamenu's "Shop by
 * brand" column: the brand facets of a one-row listing scoped to it. Fires only
 * once a department is given (when its menu opens) and is cached like the
 * taxonomy, so each menu costs one call an hour.
 *
 * `brands` is undefined while the department's own answer is loading, rather
 * than showing the previously opened department's brands.
 */
export function useDepartmentBrands(department: string | undefined) {
  const result = useProductsWithFacets(
    { department, page_size: 1 },
    { enabled: Boolean(department), staleTime: TAXONOMY_STALE_MS },
  );
  return {
    ...result,
    brands:
      result.data && !result.isPlaceholderData
        ? result.facets.brands
        : undefined,
  };
}

/**
 * The bestseller strip. `[]` is normal until something sells; the caller hides
 * or empties the strip then.
 */
export function useBestsellers(query: BestsellerQuery = {}) {
  return useQuery({
    queryKey: catalogueKeys.bestsellers(query),
    queryFn: () => catalogueApi.fetchBestsellers(query),
    staleTime: LISTING_STALE_MS,
  });
}

/* -------------------------------------------------------------------------- */
/* Detail                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * One product, by **slug**.
 *
 * `retry: false` because the failure that matters here is a 404 — a draft or
 * archived product — and retrying a 404 three times only delays the
 * `not-found.tsx` the shopper should already be looking at.
 */
export function useProductDetail(slug: string | undefined) {
  return useQuery({
    queryKey: catalogueKeys.productDetail(slug ?? ""),
    queryFn: () => catalogueApi.fetchProductDetail(slug as string),
    enabled: Boolean(slug),
    retry: false,
    staleTime: LISTING_STALE_MS,
  });
}

/**
 * The product-view beacon. A mutation because it is a POST with a side effect;
 * `retry: 0` because the contract says never to retry it. Its failures are
 * ignored on purpose (no `onError`): a missed view count must never reach the
 * shopper.
 */
export function useRecordProductView() {
  return useMutation({
    mutationFn: catalogueApi.recordProductView,
    retry: 0,
  });
}

/* -------------------------------------------------------------------------- */
/* Autocomplete                                                               */
/* -------------------------------------------------------------------------- */

/**
 * Search suggestions for an already-debounced term.
 *
 * Debouncing belongs to the input, not here — a hook cannot know how fast the
 * shopper types. What this does own is the budget: `storefront_search` is
 * **60/min/IP**, i.e. one request per second for an entire shared network, so the
 * results are cached by term (a shopper backspacing re-uses them for free) and the
 * under-2-character case never leaves the browser.
 *
 * `retry: false`: a failed suggestion lookup must fail silently. The shopper can
 * still press Enter and search, and a retry storm against a 60/min budget would
 * break the real search to fix a hint.
 */
export function useAutocomplete(term: string) {
  const trimmed = term.trim();

  return useQuery({
    queryKey: catalogueKeys.autocomplete(trimmed),
    queryFn: () => catalogueApi.fetchAutocomplete(trimmed),
    enabled: trimmed.length >= catalogueApi.AUTOCOMPLETE_MIN_CHARS,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
}
