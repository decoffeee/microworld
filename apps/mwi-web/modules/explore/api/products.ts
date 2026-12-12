"use client";

import { useMemo, useState } from "react";

import { ERROR, type ApiError } from "@/lib/errors";
import {
  toCardProducts,
  useNavigation,
  useProductsWithFacets,
} from "@/modules/catalogue";

import {
  emptyLookup,
  mergeLookup,
  toFilterOptions,
  toProductQuery,
  withTickedOptions,
  type FilterLookup,
  type ListingState,
} from "../explore.utils";
import type { ExploreFilterOptions, ProductsListResponse } from "../types";
import { PAGE_SIZE } from "../types";

const EMPTY_RESPONSE: ProductsListResponse = {
  items: [],
  total: 0,
  page: 1,
  pageSize: PAGE_SIZE,
};

export interface ExploreListing {
  /** Undefined only on the very first load. */
  data: ProductsListResponse | undefined;
  options: ExploreFilterOptions;
  /** Label → slug/id for everything seen so far. */
  lookup: FilterLookup;
  /** True once a response's facets (not a placeholder) have been read. */
  facetsReady: boolean;
  /**
   * Also true while the listing waits to be enabled, and while a ticked brand
   * name (the built-in menus' `?brand=`) waits for the facets to give its slug —
   * the response before that would list every brand.
   */
  isLoading: boolean;
  /**
   * True when the listing could not be read at all — the API down or a 5xx, not
   * an out-of-range page or a filter the catalogue does not have.
   */
  loadFailed: boolean;
  retry: () => void;
  /** True while a retry (or any refetch) is in flight. */
  retrying: boolean;
}

/**
 * The explore grid and its filter options, from one listing request with facets.
 *
 * Shared by `/explore` and `/featured/<slug>`, which differ only in `scope`.
 *
 * An out-of-range page is already empty (`listTolerant`) and a
 * `VALIDATION_ERROR` means the filters asked for something the catalogue does
 * not have, so both render as an empty grid. Any other failure is `loadFailed`:
 * the grid shows a retry rather than claim nothing matched.
 */
export function useExploreListing(
  state: ListingState,
  options: { enabled?: boolean } = {},
): ExploreListing {
  const { data: departments } = useNavigation();
  const [lookup, setLookup] = useState<FilterLookup>(emptyLookup);

  const query = toProductQuery(state, lookup);
  const result = useProductsWithFacets(query, { enabled: options.enabled });

  const built = useMemo(
    () => toFilterOptions(result.data ? result.facets : null, departments),
    [result.data, result.facets, departments],
  );

  // Remember every label → id this page has seen, so a selection keeps its
  // meaning when a later response's facets no longer list it. Starts unset so
  // the first render merges too: with server-rendered navigation and listing
  // already in the cache, `built` never changes before the URL's category and
  // brands move into the panel, and they must resolve to the same slugs the
  // server asked for (`modules/explore/index.tsx`).
  const [mergedFrom, setMergedFrom] = useState<typeof built | null>(null);
  if (mergedFrom !== built) {
    setMergedFrom(built);
    setLookup((previous) => mergeLookup(previous, built.lookup));
  }

  const error = result.error as ApiError | null;
  const loadFailed = Boolean(
    error && error.code !== ERROR.VALIDATION_ERROR && !result.data,
  );
  if (loadFailed) {
    // Logged as well as shown: the grid offers a retry for it.
    console.error("Explore listing failed", error);
  }

  const data: ProductsListResponse | undefined = result.data
    ? {
        items: toCardProducts(result.data.rows),
        total: result.data.meta.count ?? 0,
        page: result.data.meta.page ?? state.page,
        pageSize: result.data.meta.page_size ?? PAGE_SIZE,
      }
    : result.isError
      ? EMPTY_RESPONSE
      : undefined;

  const merged = mergeLookup(lookup, built.lookup);
  const facetsReady = Boolean(result.data) && !result.isPlaceholderData;
  const awaitingBrand =
    !facetsReady &&
    !result.isError &&
    state.filters.brands.some((brand) => !merged.brands.has(brand));
  const awaitingEnable = options.enabled === false && result.isPending;

  return {
    data,
    options: withTickedOptions(built.options, state.filters),
    lookup: merged,
    facetsReady,
    isLoading: result.isLoading || awaitingEnable || awaitingBrand,
    loadFailed,
    retry: () => void result.refetch(),
    retrying: result.isFetching,
  };
}
