"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import {
  Anchor,
  Box,
  Group,
  Image,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  UnstyledButton,
} from "@peppermint/ui";
import { ArrowRightIcon, SquaresFourIcon } from "@peppermint/ui/icons";

import { ProductCard } from "@/components/ProductCard";
import { Reveal } from "@/components/Reveal";
import { Section, SectionHeading } from "@/components/Section";
import { GRID, SPACING } from "@/config/theme/tokens";
import { mediaUrl } from "@/lib/media";
import { toCardProducts } from "@/modules/catalogue";
import { useHomeSections } from "@/modules/content";

import type { CategoryTabProps } from "./category.types";
import styles from "./category.module.css";

/** Placeholder tabs while the sections load. */
const TAB_SKELETON_COUNT = 6;

const TAB_COLS = { base: 4, sm: 6, md: 8, lg: 11 };

/**
 * One tab: the category's image (a neutral icon when it has none) and the
 * staff's label. A button, so the row is reachable and operable by keyboard;
 * `aria-pressed` says which one the rail below shows.
 */
function CategoryTab({ section, selected, onSelect }: CategoryTabProps) {
  const image = mediaUrl(section.category.image_url);

  return (
    <UnstyledButton
      aria-pressed={selected}
      className={selected ? styles.categoryItemActive : styles.categoryItem}
      onClick={() => onSelect(section.id)}
    >
      <Box className={styles.categoryImage}>
        {image ? (
          <Image alt="" className={styles.categoryPicture} src={image} />
        ) : (
          <SquaresFourIcon aria-hidden className={styles.categoryIcon} />
        )}
      </Box>
      <Text
        className={styles.categoryLabel}
        fz={{ base: "0.7rem", sm: "xs", lg: "sm" }}
      >
        {section.heading}
      </Text>
    </UnstyledButton>
  );
}

/**
 * "Browse based on categories" — the categories staff pin in the admin
 * (`content/public/home-sections/`), each a tab over a rail of its top
 * products as the backend ranks them. Every row arrives with its products, so
 * switching tabs makes no request.
 *
 * Nothing pinned, or the read failing, leaves the section out entirely: the
 * home page goes on without it rather than showing an empty frame.
 */
export function HomeCategory() {
  const { data: sections = [], isLoading } = useHomeSections();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // A tab that disappears on a refetch falls back to the first.
  const selected =
    sections.find((section) => section.id === selectedId) ?? sections[0];
  const products = useMemo(
    () => toCardProducts(selected?.products ?? []),
    [selected],
  );

  if (!isLoading && !selected) return null;

  return (
    <Section>
      <SectionHeading
        title="Browse based on categories"
        subtitle="Find the perfect fit for your lifestyle and needs."
      />

      <Stack my={SPACING.blockMy}>
        <SimpleGrid cols={TAB_COLS} spacing="xs">
          {isLoading
            ? Array.from({ length: TAB_SKELETON_COUNT }, (_, idx) => (
                <Skeleton key={idx} h={88} />
              ))
            : sections.map((section, idx) => (
                <Reveal key={section.id} index={idx}>
                  <CategoryTab
                    onSelect={setSelectedId}
                    section={section}
                    selected={section.id === selected?.id}
                  />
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
          ? Array.from({ length: GRID.railSkeletonCount }, (_, idx) => (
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

      {selected ? (
        <Group justify="flex-end">
          <Anchor
            component={Link}
            href={`/explore?category=${encodeURIComponent(selected.category.slug)}`}
            size="sm"
          >
            <Group component="span" gap={4} wrap="nowrap">
              See all {selected.category.name}
              <ArrowRightIcon aria-hidden size={14} />
            </Group>
          </Anchor>
        </Group>
      ) : null}
    </Section>
  );
}
