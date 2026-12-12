"use client";

import {
  Center,
  Grid,
  Pagination,
  SimpleGrid,
  Stack,
  Text,
} from "@peppermint/ui";
import { LoadError } from "@/components/LoadError";
import { ProductCard } from "@/components/ProductCard";
import { Reveal } from "@/components/Reveal";
import { GRID, SPACING } from "@/config/theme/tokens";
import type { Product } from "../types";

interface ExploreProductGridProps {
  products: Product[];
  isLoading: boolean;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  /** The listing could not be read: show a retry instead of the grid. */
  loadFailed?: boolean;
  onRetry?: () => void;
  retrying?: boolean;
}

export function ExploreProductGrid({
  products,
  isLoading,
  page,
  totalPages,
  onPageChange,
  loadFailed = false,
  onRetry,
  retrying = false,
}: ExploreProductGridProps) {
  const skeletonArray = Array(12).fill(null);

  if (loadFailed && onRetry) {
    return (
      <Grid.Col span={{ base: 12, lg: 9, xl: 10 }}>
        <LoadError
          message="We couldn't load the products."
          onRetry={onRetry}
          retrying={retrying}
        />
      </Grid.Col>
    );
  }

  if (!isLoading && products.length === 0) {
    return (
      <Grid.Col span={{ base: 12, lg: 9, xl: 10 }}>
        <Center h={400}>
          <Text size="lg" c="dimmed">
            No products match your filters.
          </Text>
        </Center>
      </Grid.Col>
    );
  }

  return (
    <Grid.Col span={{ base: 12, lg: 9, xl: 10 }}>
      <Stack gap={SPACING.stackGap}>
        <SimpleGrid cols={GRID.productCols} spacing={GRID.spacing}>
          {isLoading
            ? skeletonArray.map((_, idx) => (
                <Reveal key={idx} index={idx % GRID.railSkeletonCount}>
                  <ProductCard isLoading />
                </Reveal>
              ))
            : products.map((product, idx) => (
                <Reveal key={product.id} index={idx % GRID.railSkeletonCount}>
                  <ProductCard product={product} />
                </Reveal>
              ))}
        </SimpleGrid>

        {totalPages > 1 && (
          <Center>
            <Pagination
              value={page}
              onChange={onPageChange}
              total={totalPages}
              size="sm"
              boundaries={2}
            />
          </Center>
        )}
      </Stack>
    </Grid.Col>
  );
}
