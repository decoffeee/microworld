"use client";

import { Grid, Group, Stack, Text } from "@mantine/core";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useDebouncedValue } from "@mantine/hooks";
import { Section } from "@/components/Section";
import { EXPLORE_BRAND_PARAM, EXPLORE_QUERY_PARAM } from "@/config/navigation";
import { GRID, SPACING, TYPE } from "@/config/theme/tokens";
import type { SortOption, ExploreFilters } from "./types";
import { DEFAULT_FILTERS, FILTER_OPTIONS, PAGE_SIZE } from "./types";
import { useProductsList } from "./api/products";
import { ExploreToolbar } from "./components/ExploreToolbar";
import { ExploreFiltersPanel } from "./components/ExploreFiltersPanel";
import { ExploreProductGrid } from "./components/ExploreProductGrid";

export function ModuleExplore() {
  /**
   * The nav's category menus link here with the terms they stand for, so the
   * page opens with its search box and brand filter already set. Read once as
   * the initial state — after that the controls own it.
   */
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get(EXPLORE_QUERY_PARAM) ?? "";
  const initialBrand = searchParams.get(EXPLORE_BRAND_PARAM);

  const [searchInput, setSearchInput] = useState(initialSearch);
  const [debouncedSearch] = useDebouncedValue(searchInput, 400);
  const [filters, setFilters] = useState<ExploreFilters>(() =>
    initialBrand && FILTER_OPTIONS.brands.includes(initialBrand)
      ? { ...DEFAULT_FILTERS, brands: [initialBrand] }
      : DEFAULT_FILTERS,
  );
  const [sort, setSort] = useState<SortOption>("release_date");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useProductsList(
    debouncedSearch,
    filters,
    sort,
    page,
  );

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
