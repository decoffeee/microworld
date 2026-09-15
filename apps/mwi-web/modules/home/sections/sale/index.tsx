"use client";

import { SimpleGrid } from "@peppermint/ui";
import { ProductCard } from "@/components/ProductCard";
import { Reveal } from "@/components/Reveal";
import { Section, SectionHeading } from "@/components/Section";
import { GRID, SPACING } from "@/config/theme/tokens";
import { useSaleProducts } from "../../api/products";

const SALE_BADGE = "Sale";

export function HomeSale() {
  const { data: products = [], isLoading } = useSaleProducts();

  const skeletonArray = Array(GRID.railSkeletonCount).fill(null);

  return (
    <Section>
      <SectionHeading
        title="This week's sale."
        subtitle="Five deals, live until Sunday."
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
              <Reveal key={product.id} index={idx}>
                <ProductCard product={product} badge={SALE_BADGE} />
              </Reveal>
            ))}
      </SimpleGrid>
    </Section>
  );
}
