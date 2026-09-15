"use client";

import { Box, SimpleGrid, Stack, Text } from "@peppermint/ui";
import { ProductCard } from "@/components/ProductCard";
import { Reveal } from "@/components/Reveal";
import { Section, SectionHeading } from "@/components/Section";
import { GRID, SPACING } from "@/config/theme/tokens";
import { useCategoryProducts } from "../../api/products";
import { useState } from "react";
import styles from "./category.module.css";

const CATEGORIES = [
  { id: "mac", label: "Mac", icon: "🖥️" },
  { id: "iphone", label: "iPhone", icon: "📱" },
  { id: "ipad", label: "iPad", icon: "📑" },
  { id: "apple-watch", label: "Apple Watch", icon: "⌚" },
  { id: "apple-vision", label: "Apple Vision Pro", icon: "🥽" },
  { id: "airpods", label: "AirPods", icon: "🎧" },
  { id: "airtag", label: "AirTag", icon: "🔍" },
  { id: "apple-tv", label: "Apple TV 4K", icon: "📺" },
  { id: "homepod", label: "HomePod", icon: "🔊" },
  { id: "accessories", label: "Accessories", icon: "🎒" },
  { id: "gift-card", label: "Apple Gift Card", icon: "🎁" },
];

export function HomeCategory() {
  const { data: products = [], isLoading } = useCategoryProducts();
  const [selectedCategory, setSelectedCategory] = useState<string>("mac");

  const skeletonArray = Array(GRID.railSkeletonCount).fill(null);

  return (
    <Section>
      <SectionHeading
        title="Browse based on categories"
        subtitle="Find the perfect fit for your lifestyle and needs."
      />

      <Stack my={SPACING.blockMy}>
        <SimpleGrid cols={{ base: 4, sm: 6, md: 8, lg: 11 }} spacing="xs">
          {CATEGORIES.map((category, idx) => (
            <Reveal key={category.id} index={idx}>
              <Box
                className={
                  selectedCategory === category.id
                    ? styles.categoryItemActive
                    : styles.categoryItem
                }
                onClick={() => setSelectedCategory(category.id)}
              >
                <Box className={styles.categoryImage}>
                  <Text fz={{ base: "1.5rem", sm: "1.75rem", lg: "2rem" }}>
                    {category.icon}
                  </Text>
                </Box>
                <Text
                  fz={{ base: "0.7rem", sm: "xs", lg: "sm" }}
                  className={styles.categoryLabel}
                >
                  {category.label}
                </Text>
              </Box>
            </Reveal>
          ))}
        </SimpleGrid>
      </Stack>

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
