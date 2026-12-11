"use client";

import {
  Anchor,
  Box,
  Container,
  Group,
  Skeleton,
  Stack,
  Text,
} from "@peppermint/ui";
import { ArrowLeftIcon } from "@peppermint/ui/icons";

import Link from "next/link";
import { BANNER, SPACING, TYPE } from "@/config/theme/tokens";
import type { FeaturedCollection } from "../types";

interface FeaturedHeaderProps {
  collection?: FeaturedCollection | null;
  isLoading?: boolean;
}

/** Picks a banner gradient from the slug, so a collection always gets the same one. */
function bannerGradient(slug: string) {
  let hash = 0;
  for (const char of slug) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return BANNER.gradients[hash % BANNER.gradients.length];
}

/**
 * Full-bleed collection banner.
 *
 * Painted with a theme gradient rather than the collection's header photo.
 * Rendered as a sibling of the page `Section` rather than inside it, so the
 * artwork runs edge to edge on every viewport. Its copy is re-wrapped in a
 * `Container` so the text still lines up with the content below it.
 */
export function FeaturedBanner({ collection, isLoading }: FeaturedHeaderProps) {
  if (isLoading || !collection) {
    return <Skeleton h={SPACING.bannerH} radius={0} />;
  }

  return (
    <Box
      pos="relative"
      h={SPACING.bannerH}
      style={{
        backgroundImage: bannerGradient(collection.slug),
        overflow: "hidden",
      }}
    >
      <Container h="100%" pos="relative" style={{ zIndex: 1 }}>
        <Stack justify="space-between" h="100%" py={{ base: "md", lg: "lg" }}>
          <Anchor
            component={Link}
            href="/"
            c="gray.0"
            underline="never"
            size="xs"
          >
            <Group gap={6}>
              <ArrowLeftIcon weight="bold" />
              <Text size="xs">back to home</Text>
            </Group>
          </Anchor>

          <Box>
            <Text size="sm" c="gray.0" opacity={0.8}>
              {collection.label}
            </Text>
            <Text
              fz={{ base: "sm", lg: "md" }}
              c="gray.0"
              maw={520}
              mt="xs"
              lineClamp={3}
            >
              {collection.description}
            </Text>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}

/**
 * Collection title and tagline. Sits inside the page container, directly under
 * the full-bleed banner, with its own generous padding so the heading is not
 * crowded by the artwork above it.
 */
export function FeaturedHeading({
  collection,
  isLoading,
}: FeaturedHeaderProps) {
  if (isLoading || !collection) {
    return (
      <Group
        justify="space-between"
        align="flex-end"
        py={SPACING.bannerHeadingPy}
      >
        <Skeleton h={48} w={360} maw="100%" />
      </Group>
    );
  }

  return (
    <Group
      justify="space-between"
      align="flex-end"
      py={SPACING.bannerHeadingPy}
      gap="xs"
    >
      <Text fz={TYPE.pageTitle} fw={700}>
        {collection.title}
      </Text>
      <Text
        c="brand.8"
        fz={TYPE.pageTitle}
        fw={700}
        opacity={0.2}
        visibleFrom="lg"
      >
        {collection.tagline}
      </Text>
    </Group>
  );
}
