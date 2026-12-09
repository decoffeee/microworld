"use client";

import { Box, SimpleGrid, Stack, Text } from "@peppermint/ui";
import { ProductCard } from "@/components/ProductCard";
import { Reveal } from "@/components/Reveal";
import { Section, SectionHeading } from "@/components/Section";
import { GRID, SPACING } from "@/config/theme/tokens";
import { useCategoryProducts } from "../../api/products";
import { useState } from "react";
import styles from "./category.module.css";

/** The catalogue scope behind a tab: a category slug, narrowed to brands. */
interface CategoryScope {
  category: string;
  brands?: string[];
}

/**
 * The tab list stays built-in — the backend has no icons (D2). Each tab that has
 * a backend category carries its scope, and the rail below lists it. Tabs without
 * one show an empty rail until the catalogue has a matching category
 * (`pending-integration.md`).
 */
const APPLE: string[] = ["apple"];

const CATEGORIES: Array<{
  id: string;
  label: string;
  icon: string;
  scope?: CategoryScope;
}> = [
  {
    id: "mac",
    label: "Mac",
    icon: "🖥️",
    scope: { category: "laptops", brands: APPLE },
  },
  {
    id: "iphone",
    label: "iPhone",
    icon: "📱",
    scope: { category: "smartphones", brands: APPLE },
  },
  {
    id: "ipad",
    label: "iPad",
    icon: "📑",
    scope: { category: "tablets", brands: APPLE },
  },
  { id: "apple-watch", label: "Apple Watch", icon: "⌚" },
  { id: "apple-vision", label: "Apple Vision Pro", icon: "🥽" },
  {
    id: "airpods",
    label: "AirPods",
    icon: "🎧",
    scope: { category: "wireless-earbuds", brands: APPLE },
  },
  { id: "airtag", label: "AirTag", icon: "🔍" },
  { id: "apple-tv", label: "Apple TV 4K", icon: "📺" },
  { id: "homepod", label: "HomePod", icon: "🔊" },
  { id: "accessories", label: "Accessories", icon: "🎒" },
  { id: "gift-card", label: "Apple Gift Card", icon: "🎁" },
];

export function HomeCategory() {
  const [selectedCategory, setSelectedCategory] = useState<string>("mac");
  const selectedScope = CATEGORIES.find(
    (category) => category.id === selectedCategory,
  )?.scope;
  const { data: products = [], isLoading } = useCategoryProducts(selectedScope);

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
