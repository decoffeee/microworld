"use client";

import { useExploreListing } from "@/modules/explore/api/products";
import type { ExploreFilters, SortOption } from "@/modules/explore/types";
import { toFeaturedCollection, useCollection } from "@/modules/content";

import type { FeaturedCollection } from "../types";
import { getFeaturedCollection } from "../types";

/**
 * A collection page's header: the live collection, else the built-in one of the
 * same slug (the demo collections the home cards fall back to), else `null` —
 * the page's "no longer available" branch.
 *
 * Only a 404 means a collection is gone (`fetchCollection` reads it as `null`).
 * Any other failure falls back to a built-in collection of the slug, and
 * otherwise is `loadFailed` — a retry, never a claim it was removed (D9).
 *
 * `isLive` says which: only a live collection can scope the product grid.
 */
export function useFeaturedCollection(slug: string): {
  data: FeaturedCollection | null | undefined;
  isLoading: boolean;
  isLive: boolean;
  loadFailed: boolean;
  retry: () => void;
  retrying: boolean;
} {
  const query = useCollection(slug);
  const retry = () => void query.refetch();
  const retrying = query.isFetching;

  if (query.isPending) {
    return {
      data: undefined,
      isLoading: query.isLoading,
      isLive: false,
      loadFailed: false,
      retry,
      retrying,
    };
  }

  const live = query.data ? toFeaturedCollection(query.data) : null;
  const builtIn = getFeaturedCollection(slug);

  return {
    data: live ?? builtIn ?? null,
    isLoading: false,
    isLive: live !== null,
    loadFailed: query.isError && !builtIn,
    retry,
    retrying,
  };
}

/**
 * The collection's grid: the listing with `?collection=<slug>`, in the
 * collection's own order while the sort menu is on its default. A built-in demo
 * collection has nothing to scope by, so it lists the catalogue
 * (`pending-integration.md`). Waits until the header has said which it is.
 */
export function useCollectionProducts(
  slug: string,
  collection: { isLive: boolean; ready: boolean },
  search: string,
  filters: ExploreFilters,
  sort: SortOption,
  page: number,
) {
  return useExploreListing(
    {
      search,
      filters,
      sort,
      page,
      scope: collection.isLive ? { collection: slug } : {},
      defaultSortIsCurated: collection.isLive,
    },
    { enabled: collection.ready },
  );
}
