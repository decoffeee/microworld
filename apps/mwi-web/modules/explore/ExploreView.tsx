"use client";

import { Grid, Group, Stack, Text, useDebouncedValue } from "@peppermint/ui";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

import { Section } from "@/components/Section";
import { GRID, SPACING, TYPE } from "@/config/theme/tokens";
import type { SortOption, ExploreFilters } from "./types";
import { PAGE_SIZE } from "./types";
import { useExploreListing } from "./api/products";
import { stateFromParams, type ListingScope } from "./explore.utils";
import { ExploreToolbar } from "./components/ExploreToolbar";
import { ExploreFiltersPanel } from "./components/ExploreFiltersPanel";
import { ExploreProductGrid } from "./components/ExploreProductGrid";

/** The labels a lookup maps to any of `ids`, in the order given. */
function labelsFor(ids: string[], lookup: Map<string, string>): string[] {
  const byId = new Map([...lookup].map(([label, id]) => [id, label]));
  return ids
    .map((id) => byId.get(id))
    .filter((label): label is string => label !== undefined);
}

export function ExploreView() {
  /**
   * The URL seeds the page; after that the controls own it. A new link while
   * already here (the menus, search) changes only the query string, so the page
   * starts over from it rather than keeping the old filters.
   */
  const searchParams = useSearchParams();
  const paramsKey = searchParams.toString();
  const [initial] = useState(() => stateFromParams(searchParams));

  const [searchInput, setSearchInput] = useState(initial.search);
  const [debouncedSearch] = useDebouncedValue(searchInput, 400);
  const [filters, setFilters] = useState<ExploreFilters>(initial.filters);
  const [sort, setSort] = useState<SortOption>("release_date");
  const [page, setPage] = useState(1);
  /**
   * URL slugs apply to the listing at once, and move into the panel as ticked
   * options as soon as their labels are known.
   */
  const [scope, setScope] = useState<ListingScope>(initial.scope);

  const [seenParams, setSeenParams] = useState(paramsKey);
  if (seenParams !== paramsKey) {
    const next = stateFromParams(searchParams);
    setSeenParams(paramsKey);
    setSearchInput(next.search);
    setFilters(next.filters);
    setScope(next.scope);
    setPage(1);
  }

  const {
    data,
    isLoading,
    options,
    lookup,
    facetsReady,
    loadFailed,
    retry,
    retrying,
  } = useExploreListing({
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
          <Grid.Col span={{ base: 12, lg: 3, xl: 2 }}>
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
            loadFailed={loadFailed}
            onRetry={retry}
            retrying={retrying}
          />
        </Grid>
      </Stack>
    </Section>
  );
}
