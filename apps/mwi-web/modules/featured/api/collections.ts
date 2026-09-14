import { useQuery } from "@tanstack/react-query";
import { DUMMY_PRODUCTS } from "@/modules/explore/api/products";
import type {
  ExploreFilters,
  ProductsListResponse,
  SortOption,
} from "@/modules/explore/types";
import { PAGE_SIZE } from "@/modules/explore/types";
import type { FeaturedCollection } from "../types";
import { getFeaturedCollection } from "../types";

async function getCollection(slug: string): Promise<FeaturedCollection | null> {
  // Stub API — collection metadata will come from the CMS
  return getFeaturedCollection(slug) ?? null;
}

async function getCollectionProducts(
  slug: string,
  _search?: string,
  _filters?: Partial<ExploreFilters>,
  _sort?: SortOption,
  _page?: number,
): Promise<ProductsListResponse> {
  // Stub API — returns the dummy products assigned to this collection.
  // Real implementation will apply search, filters, sort, and pagination.
  const collection = getFeaturedCollection(slug);
  const items = collection
    ? DUMMY_PRODUCTS.filter((p) => collection.productIds.includes(p.id))
    : [];

  return {
    items,
    total: items.length,
    page: 1,
    pageSize: PAGE_SIZE,
  };
}

export function useFeaturedCollection(slug: string) {
  return useQuery({
    queryKey: ["featured-collection", slug],
    queryFn: () => getCollection(slug),
    enabled: Boolean(slug),
    staleTime: 1000 * 60 * 5,
  });
}

export function useCollectionProducts(
  slug: string,
  search?: string,
  filters?: Partial<ExploreFilters>,
  sort?: SortOption,
  page: number = 1,
) {
  return useQuery({
    queryKey: [
      "featured-collection-products",
      slug,
      search,
      filters,
      sort,
      page,
    ],
    queryFn: () => getCollectionProducts(slug, search, filters, sort, page),
    enabled: Boolean(slug),
    staleTime: 1000 * 60 * 5,
  });
}
