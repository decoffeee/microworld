import type { Product } from "@/components/ProductCard";

/** The card shape the grid renders; the catalogue adapters produce it. */
export type { Product };

export interface ProductsListResponse {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
}

export type SortOption =
  "release_date" | "price_asc" | "price_desc" | "rating" | "popularity";

export interface ExploreFilters {
  brands: string[];
  categories: string[];
  colors: string[];
  releaseYears: number[];
  processors: string[];
  ram: string[];
  storage: string[];
  priceRange: [number, number];
}

export const DEFAULT_FILTERS: ExploreFilters = {
  brands: [],
  categories: [],
  colors: [],
  releaseYears: [],
  processors: [],
  ram: [],
  storage: [],
  priceRange: [0, 600000],
};

/**
 * What the filter panel lists. Built from the live facets and navigation by
 * `toFilterOptions` (`explore.utils.ts`); each label maps back to a slug or an
 * attribute-value id there.
 */
export interface ExploreFilterOptions {
  brands: string[];
  categories: string[];
  colors: Array<{ name: string; hex: string }>;
  releaseYears: number[];
  processors: string[];
  ram: string[];
  storage: string[];
}

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "release_date", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "rating", label: "Top Rated" },
  { value: "popularity", label: "Most Popular" },
];

export const PRICE_MAX = 600000;
export const PAGE_SIZE = 12;

/** `/explore?…` — the query string the nav menus and search link with. */
export interface ModuleExploreProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}
