"use client";

import { SimpleGrid } from "@peppermint/ui";
import { ProductCard } from "@/components/ProductCard";
import { Reveal } from "@/components/Reveal";
import { Section, SectionHeading } from "@/components/Section";
import { GRID, SPACING } from "@/config/theme/tokens";
import { usePopularProducts } from "../../api/products";

export function HomePopular() {
  const { data: products = [], isLoading } = usePopularProducts();

  const skeletonArray = Array(GRID.railSkeletonCount).fill(null);

  return (
    <Section>
      <SectionHeading
        title="Popular picks from us."
        subtitle="Bestsellers that everyone loves."
      />

      <SimpleGrid
        cols={GRID.railCols}
        spacing={GRID.spacing}
        my={SPACING.blockMy}
      >
        {isLoading
          ? skeletonArray.map((_, idx) => (
              <Reveal key={idx} index={idx}>
                <ProductCard isLoading />
              </Reveal>
            ))
          : products.map((product, idx) => (
              <Reveal key={product.id} index={idx % GRID.railSkeletonCount}>
                <ProductCard product={product} />
              </Reveal>
            ))}
      </SimpleGrid>
    </Section>
  );
}
