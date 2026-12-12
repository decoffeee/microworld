"use client";

import { Center, Grid, Stack, Text, useDebouncedValue } from "@peppermint/ui";

import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { LoadError } from "@/components/LoadError";
import { Section } from "@/components/Section";
import { GRID, SPACING } from "@/config/theme/tokens";
import { ExploreFiltersPanel } from "@/modules/explore/components/ExploreFiltersPanel";
import { ExploreProductGrid } from "@/modules/explore/components/ExploreProductGrid";
import { ExploreToolbar } from "@/modules/explore/components/ExploreToolbar";
import type { ExploreFilters, SortOption } from "@/modules/explore/types";
import { DEFAULT_FILTERS, PAGE_SIZE } from "@/modules/explore/types";
import {
  useCollectionProducts,
  useFeaturedCollection,
} from "./api/collections";
import { FeaturedBanner, FeaturedHeading } from "./components/FeaturedHeader";

export function FeaturedView() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? "";

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch] = useDebouncedValue(searchInput, 400);
  const [filters, setFilters] = useState<ExploreFilters>(DEFAULT_FILTERS);
  const [sort, setSort] = useState<SortOption>("release_date");
  const [page, setPage] = useState(1);

  const {
    data: collection,
    isLoading: collectionLoading,
    isLive,
    loadFailed: collectionFailed,
    retry: retryCollection,
    retrying: retryingCollection,
  } = useFeaturedCollection(slug);

  const { data, isLoading, options, loadFailed, retry, retrying } =
    useCollectionProducts(
      slug,
      { isLive, ready: collection !== undefined },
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

  if (collectionFailed) {
    return (
      <Section variant="page">
        <LoadError
          message="We couldn't load this collection."
          onRetry={retryCollection}
          retrying={retryingCollection}
        />
      </Section>
    );
  }

  if (slug && !collectionLoading && !collection) {
    return (
      <Section variant="page">
        <Center h={400}>
          <Text size="lg" c="dimmed">
            This collection is no longer available.
          </Text>
        </Center>
      </Section>
    );
  }

  return (
    <>
      {/* Banner: full-bleed, so it sits outside the page container */}
      <FeaturedBanner collection={collection} isLoading={collectionLoading} />

      <Section variant="page" pt={0}>
        {/* Collection heading — its own padding separates it from the banner */}
        <FeaturedHeading
          collection={collection}
          isLoading={collectionLoading}
        />

        <Stack gap={SPACING.blockMy}>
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
              loadFailed={loadFailed}
              onRetry={retry}
              retrying={retrying}
            />
          </Grid>
        </Stack>
      </Section>
    </>
  );
}
