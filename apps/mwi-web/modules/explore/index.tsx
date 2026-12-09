"use client";

import { Grid, Group, Stack, Text, useDebouncedValue } from "@peppermint/ui";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

import { Section } from "@/components/Section";
import {
  EXPLORE_BRAND_PARAM,
  EXPLORE_BRANDS_PARAM,
  EXPLORE_CATEGORY_PARAM,
  EXPLORE_DEPARTMENT_PARAM,
  EXPLORE_QUERY_PARAM,
} from "@/config/navigation";
import { GRID, SPACING, TYPE } from "@/config/theme/tokens";
import type { SortOption, ExploreFilters } from "./types";
import { DEFAULT_FILTERS, PAGE_SIZE } from "./types";
import { useExploreListing } from "./api/products";
import type { ListingScope } from "./explore.utils";

/** Comma-separated slugs from a URL param. */
function slugList(value: string | null): string[] {
  return (value ?? "")
    .split(",")
    .map((slug) => slug.trim())
    .filter(Boolean);
}

/** The labels a lookup maps to any of `ids`, in the order given. */
function labelsFor(ids: string[], lookup: Map<string, string>): string[] {
  const byId = new Map([...lookup].map(([label, id]) => [id, label]));
  return ids
    .map((id) => byId.get(id))
    .filter((label): label is string => label !== undefined);
}
import { ExploreToolbar } from "./components/ExploreToolbar";
import { ExploreFiltersPanel } from "./components/ExploreFiltersPanel";
import { ExploreProductGrid } from "./components/ExploreProductGrid";

export function ModuleExplore() {
  /**
   * The nav's menus link here with what they stand for: a category, department
   * or brands by slug (the live menus), or a search term and a brand name (the
   * built-in ones). Read once as the initial state — after that the controls
   * own it.
   */
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get(EXPLORE_QUERY_PARAM) ?? "";
  const initialBrand = searchParams.get(EXPLORE_BRAND_PARAM);

  const [searchInput, setSearchInput] = useState(initialSearch);
  const [debouncedSearch] = useDebouncedValue(searchInput, 400);
  const [filters, setFilters] = useState<ExploreFilters>(() =>
    initialBrand
      ? { ...DEFAULT_FILTERS, brands: [initialBrand] }
      : DEFAULT_FILTERS,
  );
  const [sort, setSort] = useState<SortOption>("release_date");
  const [page, setPage] = useState(1);
  /**
   * URL slugs apply to the listing at once, and move into the panel as ticked
   * options as soon as their labels are known.
   */
  const [scope, setScope] = useState<ListingScope>(() => ({
    category: searchParams.get(EXPLORE_CATEGORY_PARAM) ?? undefined,
    department: searchParams.get(EXPLORE_DEPARTMENT_PARAM) ?? undefined,
    brands: slugList(searchParams.get(EXPLORE_BRANDS_PARAM)),
  }));

  const { data, isLoading, options, lookup, facetsReady } = useExploreListing({
    search: debouncedSearch,
    filters,
    sort,
    page,
    scope,
  });

  const urlCategory = scope.category
    ? labelsFor([scope.category], lookup.categories)
    : [];
  const urlBrands =
    facetsReady && scope.brands?.length
      ? labelsFor(scope.brands, lookup.brands)
      : [];
  if (urlCategory.length > 0 || (facetsReady && scope.brands?.length)) {
    setScope((current) => ({
      ...current,
      category: urlCategory.length > 0 ? undefined : current.category,
      brands: facetsReady ? [] : current.brands,
    }));
    setFilters((current) => ({
      ...current,
      categories: [...new Set([...current.categories, ...urlCategory])],
      brands: [...new Set([...current.brands, ...urlBrands])],
    }));
  }

  const totalPages = useMemo(() => {
    if (!data) return 1;
    return Math.ceil(data.total / PAGE_SIZE);
  }, [data]);

  const handleFiltersChange = (newFilters: ExploreFilters) => {
    setFilters(newFilters);
    setPage(1);
  };

  const handleSortChange = (newSort: SortOption) => {
    setSort(newSort);
    setPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    setPage(1);
  };

  return (
    <Section variant="page">
      <Stack gap={SPACING.blockMy}>
        {/* Header */}
        <Group justify="space-between" align="flex-end" py={SPACING.headerPy}>
          <Text fz={TYPE.pageTitle} fw={700}>
            explore products
          </Text>
          <Text
            c="brand.8"
            fz={TYPE.pageTitle}
            fw={700}
            opacity={0.2}
            visibleFrom="lg"
          >
            seek your tech.
          </Text>
        </Group>

        {/* Toolbar */}
        <ExploreToolbar
          search={searchInput}
          onSearchChange={handleSearchChange}
          sort={sort}
          onSortChange={handleSortChange}
          total={data?.total ?? 0}
          page={page}
          pageSize={PAGE_SIZE}
          isLoading={isLoading}
        />

        {/* Content: Filters + Grid */}
        <Grid columns={12} gap={GRID.colGap}>
          <Grid.Col span={{ base: 12, lg: 2 }}>
            <ExploreFiltersPanel
              filters={filters}
              options={options}
              onChange={handleFiltersChange}
            />
          </Grid.Col>

          <ExploreProductGrid
            products={data?.items ?? []}
            isLoading={isLoading}
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </Grid>
      </Stack>
    </Section>
  );
}
